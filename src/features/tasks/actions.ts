"use server";

import {
  checklistSchema,
  childRefSchema,
  commentSchema,
  idSchema,
  moveSchema,
  taskRefSchema,
  taskSchema,
  toggleSchema,
  versionSchema,
} from "@/features/tasks/schemas";
import * as tasks from "@/features/tasks/server/task-service";
import { act, done } from "@/server/action";
import { getTimeZone } from "@/server/time-zone";

const parseId = (value: unknown) => idSchema.parse(value);

export async function createTaskAction(projectId: string, input: unknown) {
  return act(taskSchema, input, async (user, values) => {
    await tasks.createTask(user.id, parseId(projectId), values, await getTimeZone());
    return done("Task created.");
  });
}

export async function updateTaskAction(
  projectId: string,
  taskId: string,
  version: number,
  input: unknown,
) {
  return act(taskSchema, input, async (user, values) => {
    await tasks.editTask(
      user.id,
      parseId(projectId),
      parseId(taskId),
      versionSchema.parse(version),
      values,
      await getTimeZone(),
    );
    return done("Task saved.");
  });
}

export async function moveTaskAction(input: unknown) {
  return act(moveSchema, input, async (user, move) => {
    await tasks.moveTask(user.id, move.projectId, move.taskId, move.status, move.beforeId);
    return done("Task moved.");
  });
}

export async function deleteTaskAction(input: unknown, listHref: string) {
  return act(taskRefSchema, input, async (user, ref) => {
    await tasks.deleteTask(user.id, ref.projectId, ref.taskId);
    // Only in-app task lists are accepted as a destination.
    const href = /^\/projects\/[a-z0-9-]+\/tasks$/i.test(listHref) ? listHref : "/projects";
    return done("Task deleted.", href);
  });
}

export async function addChecklistItemAction(projectId: string, taskId: string, input: unknown) {
  return act(checklistSchema, input, async (user, { content }) => {
    await tasks.addChecklistItem(user.id, parseId(projectId), parseId(taskId), content);
    return done("Item added.");
  });
}

export async function toggleChecklistItemAction(input: unknown) {
  return act(toggleSchema, input, async (user, data) => {
    await tasks.toggleChecklistItem(user.id, data.projectId, data.taskId, data.itemId, data.done);
    return done("Checklist updated.");
  });
}

export async function removeChecklistItemAction(input: unknown) {
  return act(childRefSchema, input, async (user, data) => {
    await tasks.removeChecklistItem(user.id, data.projectId, data.taskId, data.itemId);
    return done("Item removed.");
  });
}

export async function addCommentAction(projectId: string, taskId: string, input: unknown) {
  return act(commentSchema, input, async (user, { body }) => {
    await tasks.addComment(user.id, parseId(projectId), parseId(taskId), body);
    return done("Comment added.");
  });
}

export async function removeCommentAction(input: unknown) {
  return act(childRefSchema, input, async (user, data) => {
    await tasks.removeComment(user.id, data.projectId, data.taskId, data.itemId);
    return done("Comment deleted.");
  });
}
