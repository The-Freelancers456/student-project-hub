import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { TaskPriority, TaskStatus } from "@/generated/prisma/enums";
import type { Client } from "@/features/projects/server/project-repository";
import { db } from "@/server/db";

const live = { deletedAt: null };

const listSelect = {
  id: true,
  number: true,
  title: true,
  status: true,
  priority: true,
  rank: true,
  version: true,
  startDate: true,
  dueDate: true,
  recurrenceRule: true,
  assignees: { select: { userId: true, user: { select: { name: true } } } },
  checklist: { select: { isDone: true } },
  _count: { select: { comments: { where: live } } },
} satisfies Prisma.TaskSelect;

export const MAX_TASKS = 500;

export const listTasks = (projectId: string) =>
  db.task.findMany({
    where: { projectId, ...live },
    select: listSelect,
    take: MAX_TASKS,
    orderBy: { number: "asc" },
  });

export type TaskSummary = Awaited<ReturnType<typeof listTasks>>[number];

export const findTaskByNumber = (projectId: string, number: number) =>
  db.task.findFirst({
    where: { projectId, number, ...live },
    include: {
      assignees: { select: { userId: true } },
      checklist: { orderBy: [{ rank: "asc" }, { id: "asc" }] },
      creator: { select: { name: true } },
      comments: {
        where: live,
        orderBy: { createdAt: "asc" },
        take: 200,
        select: {
          id: true,
          authorId: true,
          plainText: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
    },
  });

/** Always scoped by project, so an ID from elsewhere matches nothing. */
export const findTask = (client: Client, projectId: string, id: string) =>
  client.task.findFirst({
    where: { id, projectId, ...live },
    include: { assignees: { select: { userId: true } }, checklist: true },
  });

export const countTasks = (client: Client, projectId: string) =>
  client.task.count({ where: { projectId, ...live } });

export const columnRanks = (client: Client, projectId: string, status: TaskStatus, skip?: string) =>
  client.task.findMany({
    where: { projectId, status, ...live, ...(skip && { id: { not: skip } }) },
    select: { id: true, rank: true },
  });

export async function nextNumber(client: Client, projectId: string) {
  const { taskCounter } = await client.project.update({
    where: { id: projectId },
    data: { taskCounter: { increment: 1 } },
    select: { taskCounter: true },
  });
  return taskCounter;
}

export const memberIds = async (client: Client, projectId: string) =>
  client.projectMember.findMany({
    where: { projectId },
    select: { userId: true, user: { select: { name: true } } },
  });

export const hasMilestone = async (client: Client, projectId: string, id: string) =>
  (await client.milestone.count({ where: { id, projectId } })) > 0;

export interface TaskFields {
  title: string;
  description: Prisma.InputJsonValue | undefined;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: Date | null;
  dueDate: Date | null;
  recurrenceRule: string | null;
  milestoneId: string | null;
  completedAt: Date | null;
}

export const insertTask = (
  client: Client,
  data: TaskFields & {
    projectId: string;
    number: number;
    rank: string;
    creatorId: string | null;
    recurrenceOfId?: string;
    occurrenceAt?: Date;
  },
  assigneeIds: string[],
) =>
  client.task.create({
    data: { ...data, assignees: { create: assigneeIds.map((userId) => ({ userId })) } },
    select: { id: true, number: true },
  });

export const updateTask = (client: Client, id: string, data: Prisma.TaskUncheckedUpdateInput) =>
  client.task.update({ where: { id }, data: { ...data, version: { increment: 1 } } });

export async function setAssignees(client: Client, taskId: string, userIds: string[]) {
  await client.taskAssignee.deleteMany({ where: { taskId } });
  await client.taskAssignee.createMany({ data: userIds.map((userId) => ({ taskId, userId })) });
}

export const findOccurrence = (client: Client, seriesId: string, occurrenceAt: Date) =>
  client.task.findFirst({
    where: { recurrenceOfId: seriesId, occurrenceAt },
    select: { id: true },
  });

export const copyChecklist = (
  client: Client,
  taskId: string,
  items: Array<{ content: string; rank: string }>,
) =>
  client.checklistItem.createMany({
    data: items.map(({ content, rank }) => ({ taskId, content, rank })),
  });

export const insertItem = (client: Client, taskId: string, content: string, rank: string) =>
  client.checklistItem.create({ data: { taskId, content, rank } });

export const setItemDone = async (client: Client, taskId: string, id: string, isDone: boolean) =>
  (await client.checklistItem.updateMany({ where: { id, taskId }, data: { isDone } })).count > 0;

export const deleteItem = async (client: Client, taskId: string, id: string) =>
  (await client.checklistItem.deleteMany({ where: { id, taskId } })).count > 0;

export const insertComment = (
  client: Client,
  data: { taskId: string; authorId: string; body: Prisma.InputJsonValue; plainText: string },
  mentionedIds: string[],
) =>
  client.comment.create({
    data: { ...data, mentions: { create: mentionedIds.map((userId) => ({ userId })) } },
    select: { id: true },
  });

export const findComment = (client: Client, taskId: string, id: string) =>
  client.comment.findFirst({ where: { id, taskId, ...live }, select: { authorId: true } });

export const softDeleteComment = (client: Client, id: string) =>
  client.comment.update({ where: { id }, data: { deletedAt: new Date() } });

export const notify = (
  client: Client,
  userIds: string[],
  notice: { type: "ASSIGNMENT" | "MENTION" | "COMMENT"; title: string; href: string },
) => client.notification.createMany({ data: userIds.map((userId) => ({ userId, ...notice })) });

export const projectRef = (client: Client, projectId: string) =>
  client.project.findUniqueOrThrow({ where: { id: projectId }, select: { slug: true } });

export const listTaskActivity = (projectId: string, taskId: string) =>
  db.activityLog.findMany({
    where: { projectId, entityType: "task", entityId: taskId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      action: true,
      changes: true,
      createdAt: true,
      actor: { select: { name: true } },
    },
  });
