import "server-only";

import { randomBytes } from "node:crypto";

import { label, type ProjectStatus } from "@/features/projects/labels";
import { can, type Permission } from "@/features/projects/policy";
import type { ProjectData } from "@/features/projects/schemas";
import { forbiddenError, notFoundError, ProjectError } from "./errors";
import * as repo from "./project-repository";

export const MAX_OWNED_PROJECTS = 50;

/** The one authorisation gate for project data. */
export async function authorise(
  projectId: string,
  userId: string,
  permission: Permission,
  client?: repo.Client,
) {
  const role = await repo.findRole(projectId, userId, client);
  if (!role) throw notFoundError();
  if (!can(role, permission)) throw forbiddenError();
  return role;
}

const slugify = (title: string) => {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return `${base || "project"}-${randomBytes(4).toString("hex")}`;
};

export async function createProject(userId: string, data: ProjectData) {
  if ((await repo.countOwnedProjects(userId)) >= MAX_OWNED_PROJECTS) {
    throw new ProjectError(`You can own at most ${MAX_OWNED_PROJECTS} projects.`);
  }
  return repo.insertProject(userId, slugify(data.fields.title), data);
}

/** Checks permission, applies the change and records it, all in one transaction. */
function change<T>(
  projectId: string,
  userId: string,
  permission: Permission,
  run: (tx: repo.Client) => Promise<{
    action: string;
    entityType: string;
    entityId: string;
    subject?: string;
    result?: T;
  }>,
) {
  return repo.transaction(async (tx) => {
    await authorise(projectId, userId, permission, tx);
    const { result, ...entry } = await run(tx);
    await repo.logActivity(tx, { projectId, actorId: userId, ...entry });
    return result;
  });
}

export const editProject = (userId: string, projectId: string, data: ProjectData) =>
  change(projectId, userId, "project.update", async (tx) => {
    await repo.updateProject(tx, projectId, data);
    return { action: "project.updated", entityType: "project", entityId: projectId };
  });

export const changeStatus = (userId: string, projectId: string, status: ProjectStatus) =>
  change(projectId, userId, "project.status", async (tx) => {
    await repo.updateStatus(tx, projectId, status);
    return {
      action: "project.status",
      entityType: "project",
      entityId: projectId,
      subject: label(status),
    };
  });

export async function deleteProject(userId: string, projectId: string, confirmation: string) {
  await authorise(projectId, userId, "project.delete");
  const project = await repo.findTitle(projectId);
  if (project?.title !== confirmation.trim()) {
    throw new ProjectError("Type the project title exactly to delete it.");
  }
  await repo.softDeleteProject(projectId);
}

export const addMilestone = (userId: string, projectId: string, data: repo.MilestoneData) =>
  change(projectId, userId, "milestone.manage", async (tx) => {
    const milestone = await repo.insertMilestone(tx, projectId, data);
    return {
      action: "milestone.created",
      entityType: "milestone",
      entityId: milestone.id,
      subject: data.title,
    };
  });

export const editMilestone = (
  userId: string,
  projectId: string,
  id: string,
  data: repo.MilestoneData,
) =>
  change(projectId, userId, "milestone.manage", async (tx) => {
    if (!(await repo.updateMilestone(tx, projectId, id, data))) throw notFoundError();
    return {
      action: "milestone.updated",
      entityType: "milestone",
      entityId: id,
      subject: data.title,
    };
  });

export const removeMilestone = (userId: string, projectId: string, id: string) =>
  change(projectId, userId, "milestone.manage", async (tx) => {
    const removed = await repo.deleteMilestone(tx, projectId, id);
    if (!removed) throw notFoundError();
    return {
      action: "milestone.deleted",
      entityType: "milestone",
      entityId: id,
      subject: removed.title,
    };
  });

type NoteData = { title: string; body: string };

export const addNote = (userId: string, projectId: string, note: NoteData) =>
  change(projectId, userId, "note.write", async (tx) => {
    const created = await repo.insertNote(tx, projectId, userId, note);
    return {
      action: "note.created",
      entityType: "note",
      entityId: created.id,
      subject: note.title,
    };
  });

/** Writers change their own notes; moderators change any. */
async function ownNote(tx: repo.Client, userId: string, projectId: string, id: string) {
  const note = await repo.findNote(tx, projectId, id);
  if (!note) throw notFoundError();
  if (note.authorId !== userId) await authorise(projectId, userId, "note.moderate", tx);
  return note;
}

export const editNote = (userId: string, projectId: string, id: string, data: NoteData) =>
  change(projectId, userId, "note.write", async (tx) => {
    await ownNote(tx, userId, projectId, id);
    await repo.updateNote(tx, id, data);
    return { action: "note.updated", entityType: "note", entityId: id, subject: data.title };
  });

export const removeNote = (userId: string, projectId: string, id: string) =>
  change(projectId, userId, "note.write", async (tx) => {
    const note = await ownNote(tx, userId, projectId, id);
    await repo.softDeleteNote(tx, id);
    return { action: "note.deleted", entityType: "note", entityId: id, subject: note.title };
  });
