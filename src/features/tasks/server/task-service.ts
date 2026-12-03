import "server-only";

import { label } from "@/features/projects/labels";
import { forbiddenError, notFoundError, ProjectError } from "@/features/projects/server/errors";
import {
  logActivity,
  withProjectLock,
  type Client,
} from "@/features/projects/server/project-repository";
import { authorise } from "@/features/projects/server/project-service";
import { can, type Permission } from "@/features/projects/policy";
import type { TaskStatus } from "@/features/tasks/constants";
import { findMentions } from "@/features/tasks/mentions";
import { rankBefore } from "@/features/tasks/ordering";
import { fromRule, nextOccurrence, toRule } from "@/features/tasks/recurrence";
import type { TaskValues } from "@/features/tasks/schemas";
import { zonedTime } from "@/lib/time";
import { withinLimits } from "@/server/rate-limit";
import * as repo from "./task-repository";

const richText = (text: string) => ({
  type: "doc",
  content: text.split("\n").map((line) => ({
    type: "paragraph",
    content: line ? [{ type: "text", text: line }] : [],
  })),
});

/**
 * Every task change runs under the project lock, after checking the role inside
 * it, so ordering, numbering and recurrence cannot race.
 */
function inProject<T>(
  projectId: string,
  userId: string,
  permission: Permission,
  run: (tx: Client, role: Awaited<ReturnType<typeof authorise>>) => Promise<T>,
) {
  return withProjectLock(projectId, async (tx) =>
    run(tx, await authorise(projectId, userId, permission, tx)),
  );
}

async function requireTask(tx: Client, projectId: string, taskId: string) {
  const task = await repo.findTask(tx, projectId, taskId);
  if (!task) throw notFoundError();
  return task;
}

const record = (
  tx: Client,
  projectId: string,
  actorId: string,
  action: string,
  taskId: string,
  subject?: string,
) => logActivity(tx, { projectId, actorId, action, entityType: "task", entityId: taskId, subject });

const taskHref = async (tx: Client, projectId: string, number: number) =>
  `/projects/${(await repo.projectRef(tx, projectId)).slug}/tasks/${number}`;

/** Assignees and milestone must belong to this project. */
async function checkReferences(tx: Client, projectId: string, values: TaskValues) {
  const members = new Set((await repo.memberIds(tx, projectId)).map((member) => member.userId));
  const assignees = [...new Set(values.assigneeIds)];
  if (assignees.some((id) => !members.has(id))) {
    throw new ProjectError("Tasks can be assigned only to project members.");
  }
  if (values.milestoneId && !(await repo.hasMilestone(tx, projectId, values.milestoneId))) {
    throw notFoundError();
  }
  return assignees;
}

/** Date inputs are whole days in the author's time zone. */
function toFields(values: TaskValues, timeZone: string, completedAt: Date | null) {
  return {
    title: values.title,
    description: richText(values.description),
    status: values.status,
    priority: values.priority,
    startDate: values.startDate ? zonedTime(values.startDate, "00:00:00", timeZone) : null,
    dueDate: values.dueDate ? zonedTime(values.dueDate, "23:59:59", timeZone) : null,
    recurrenceRule: toRule(values.recurrence),
    milestoneId: values.milestoneId || null,
    completedAt: values.status === "DONE" ? (completedAt ?? new Date()) : null,
  };
}

async function notifyAssigned(
  tx: Client,
  projectId: string,
  actorId: string,
  userIds: string[],
  task: { number: number; title: string },
) {
  const others = userIds.filter((id) => id !== actorId);
  if (others.length === 0) return;
  await repo.notify(tx, others, {
    type: "ASSIGNMENT",
    title: `You were assigned: ${task.title}`,
    href: await taskHref(tx, projectId, task.number),
  });
}

/**
 * Completing a repeating task creates the next one and moves the schedule to it,
 * so reopening and completing again cannot start a second series.
 */
async function repeatIfDone(tx: Client, projectId: string, taskId: string) {
  const task = await requireTask(tx, projectId, taskId);
  const recurrence = fromRule(task.recurrenceRule);
  if (task.status !== "DONE" || recurrence === "NONE" || !task.dueDate) return;

  const due = nextOccurrence(task.dueDate, recurrence, new Date());
  const seriesId = task.recurrenceOfId ?? task.id;
  if (!(await repo.findOccurrence(tx, seriesId, due))) {
    const next = await repo.insertTask(
      tx,
      {
        projectId,
        number: await repo.nextNumber(tx, projectId),
        rank: rankBefore(await repo.columnRanks(tx, projectId, "TODO"), null),
        creatorId: task.creatorId,
        title: task.title,
        description: task.description ?? undefined,
        status: "TODO",
        priority: task.priority,
        startDate: null,
        dueDate: due,
        recurrenceRule: task.recurrenceRule,
        milestoneId: task.milestoneId,
        completedAt: null,
        recurrenceOfId: seriesId,
        occurrenceAt: due,
      },
      task.assignees.map((item) => item.userId),
    );
    await repo.copyChecklist(tx, next.id, task.checklist);
  }
  await repo.updateTask(tx, task.id, { recurrenceRule: null });
}

export const createTask = (
  userId: string,
  projectId: string,
  values: TaskValues,
  timeZone: string,
) =>
  inProject(projectId, userId, "task.write", async (tx) => {
    if ((await repo.countTasks(tx, projectId)) >= repo.MAX_TASKS) {
      throw new ProjectError(`A project can have at most ${repo.MAX_TASKS} tasks.`);
    }
    const assignees = await checkReferences(tx, projectId, values);
    const task = await repo.insertTask(
      tx,
      {
        ...toFields(values, timeZone, null),
        projectId,
        creatorId: userId,
        number: await repo.nextNumber(tx, projectId),
        rank: rankBefore(await repo.columnRanks(tx, projectId, values.status), null),
      },
      assignees,
    );
    await record(tx, projectId, userId, "task.created", task.id, values.title);
    await notifyAssigned(tx, projectId, userId, assignees, { ...task, title: values.title });
    await repeatIfDone(tx, projectId, task.id);
    return task;
  });

export const editTask = (
  userId: string,
  projectId: string,
  taskId: string,
  version: number,
  values: TaskValues,
  timeZone: string,
) =>
  inProject(projectId, userId, "task.write", async (tx) => {
    const task = await requireTask(tx, projectId, taskId);
    if (task.version !== version) {
      throw new ProjectError("Someone else changed this task. Reload the page and try again.");
    }
    const assignees = await checkReferences(tx, projectId, values);
    const rank =
      values.status === task.status
        ? task.rank
        : rankBefore(await repo.columnRanks(tx, projectId, values.status, taskId), null);
    await repo.updateTask(tx, taskId, { ...toFields(values, timeZone, task.completedAt), rank });
    await repo.setAssignees(tx, taskId, assignees);
    await record(tx, projectId, userId, "task.updated", taskId, values.title);
    const before = new Set(task.assignees.map((item) => item.userId));
    await notifyAssigned(
      tx,
      projectId,
      userId,
      assignees.filter((id) => !before.has(id)),
      { number: task.number, title: values.title },
    );
    await repeatIfDone(tx, projectId, taskId);
  });

export const moveTask = (
  userId: string,
  projectId: string,
  taskId: string,
  status: TaskStatus,
  beforeId: string | null,
) =>
  inProject(projectId, userId, "task.write", async (tx) => {
    const task = await requireTask(tx, projectId, taskId);
    const rank = rankBefore(await repo.columnRanks(tx, projectId, status, taskId), beforeId);
    const completedAt = status === "DONE" ? (task.completedAt ?? new Date()) : null;
    await repo.updateTask(tx, taskId, { status, rank, completedAt });
    if (status !== task.status) {
      await record(
        tx,
        projectId,
        userId,
        "task.moved",
        taskId,
        `${task.title} to ${label(status)}`,
      );
      await repeatIfDone(tx, projectId, taskId);
    }
  });

export const deleteTask = (userId: string, projectId: string, taskId: string) =>
  inProject(projectId, userId, "task.write", async (tx, role) => {
    const task = await requireTask(tx, projectId, taskId);
    if (task.creatorId !== userId && !can(role, "task.delete")) throw forbiddenError();
    await repo.updateTask(tx, taskId, { deletedAt: new Date() });
    await record(tx, projectId, userId, "task.deleted", taskId, task.title);
  });

export const addChecklistItem = (
  userId: string,
  projectId: string,
  taskId: string,
  content: string,
) =>
  inProject(projectId, userId, "task.write", async (tx) => {
    const task = await requireTask(tx, projectId, taskId);
    if (task.checklist.length >= 50) throw new ProjectError("A checklist holds at most 50 items.");
    await repo.insertItem(tx, taskId, content, rankBefore(task.checklist, null));
  });

export const toggleChecklistItem = (
  userId: string,
  projectId: string,
  taskId: string,
  itemId: string,
  done: boolean,
) =>
  inProject(projectId, userId, "task.write", async (tx) => {
    await requireTask(tx, projectId, taskId);
    if (!(await repo.setItemDone(tx, taskId, itemId, done))) throw notFoundError();
  });

export const removeChecklistItem = (
  userId: string,
  projectId: string,
  taskId: string,
  itemId: string,
) =>
  inProject(projectId, userId, "task.write", async (tx) => {
    await requireTask(tx, projectId, taskId);
    if (!(await repo.deleteItem(tx, taskId, itemId))) throw notFoundError();
  });

export async function addComment(userId: string, projectId: string, taskId: string, body: string) {
  // Authorise first, so outsiders cannot spend anyone's allowance.
  await authorise(projectId, userId, "comment.write");
  if (!(await withinLimits([`comment:user:${userId}`, 120, 60 * 60]))) {
    throw new ProjectError("Too many comments. Try again later.");
  }

  await inProject(projectId, userId, "comment.write", async (tx) => {
    const task = await requireTask(tx, projectId, taskId);
    const members = await repo.memberIds(tx, projectId);
    const mentioned = findMentions(
      body,
      members.map((member) => ({ id: member.userId, name: member.user.name })),
    ).filter((id) => id !== userId);
    await repo.insertComment(
      tx,
      { taskId, authorId: userId, body: richText(body), plainText: body },
      mentioned,
    );
    await record(tx, projectId, userId, "task.commented", taskId, task.title);

    const current = new Set(members.map((member) => member.userId));
    const followers = [task.creatorId, ...task.assignees.map((item) => item.userId)].filter(
      (id): id is string => !!id && id !== userId && current.has(id) && !mentioned.includes(id),
    );
    const href = await taskHref(tx, projectId, task.number);
    if (mentioned.length) {
      await repo.notify(tx, mentioned, {
        type: "MENTION",
        title: `You were mentioned on: ${task.title}`,
        href,
      });
    }
    if (followers.length) {
      await repo.notify(tx, [...new Set(followers)], {
        type: "COMMENT",
        title: `New comment on: ${task.title}`,
        href,
      });
    }
  });
}

export const removeComment = (userId: string, projectId: string, taskId: string, id: string) =>
  inProject(projectId, userId, "comment.write", async (tx, role) => {
    await requireTask(tx, projectId, taskId);
    const comment = await repo.findComment(tx, taskId, id);
    if (!comment) throw notFoundError();
    if (comment.authorId !== userId && !can(role, "comment.moderate")) throw forbiddenError();
    await repo.softDeleteComment(tx, id);
  });
