import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { MilestoneStatus, ProjectStatus } from "@/generated/prisma/enums";
import type { ProjectData } from "@/features/projects/schemas";
import { db } from "@/server/db";

export type Client = Prisma.TransactionClient;

export const transaction = <T>(run: (tx: Client) => Promise<T>) => db.$transaction(run);

/**
 * Serialises membership changes on one project, so rules such as "keep an owner"
 * cannot be broken by two requests arriving together.
 */
export function withProjectLock<T>(projectId: string, run: (tx: Client) => Promise<T>) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId} FOR UPDATE`;
    return run(tx);
  });
}

export const findRole = async (projectId: string, userId: string, client: Client = db) =>
  (
    await client.projectMember.findFirst({
      where: { projectId, userId, project: { deletedAt: null } },
      select: { role: true },
    })
  )?.role ?? null;

export function logActivity(
  client: Client,
  entry: {
    projectId: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    subject?: string;
  },
) {
  const { subject, ...data } = entry;
  return client.activityLog.create({ data: { ...data, changes: subject ? { subject } : {} } });
}

export const listProjects = (userId: string) =>
  db.project.findMany({
    where: { deletedAt: null, members: { some: { userId } } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      status: true,
      dueDate: true,
      members: { where: { userId }, select: { role: true } },
      _count: { select: { members: true } },
    },
  });

export const countOwnedProjects = (userId: string) =>
  db.project.count({ where: { deletedAt: null, members: { some: { userId, role: "OWNER" } } } });

/** Scoped by membership: returns nothing to anyone else. */
export const findProjectBySlug = (slug: string, userId: string) =>
  db.project.findFirst({
    where: { slug, deletedAt: null, members: { some: { userId } } },
    include: {
      technologies: { select: { technology: { select: { name: true } } } },
      members: {
        orderBy: { joinedAt: "asc" },
        select: { userId: true, role: true, joinedAt: true, user: { select: { name: true } } },
      },
    },
  });

async function setTechnologies(client: Client, projectId: string, names: string[]) {
  await client.projectTechnology.deleteMany({ where: { projectId } });
  for (const name of names) {
    const existing = await client.technology.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    const technology =
      existing ??
      (await client.technology.upsert({ where: { name }, create: { name }, update: {} }));
    await client.projectTechnology.createMany({
      data: { projectId, technologyId: technology.id },
      skipDuplicates: true,
    });
  }
}

export function insertProject(userId: string, slug: string, data: ProjectData) {
  return db.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: { ...data.fields, slug, members: { create: { userId, role: "OWNER" } } },
      select: { id: true, slug: true },
    });
    await setTechnologies(tx, project.id, data.technologies);
    await logActivity(tx, {
      projectId: project.id,
      actorId: userId,
      action: "project.created",
      entityType: "project",
      entityId: project.id,
    });
    return project;
  });
}

export async function updateProject(client: Client, projectId: string, data: ProjectData) {
  await client.project.update({ where: { id: projectId }, data: data.fields });
  await setTechnologies(client, projectId, data.technologies);
}

export const updateStatus = (client: Client, projectId: string, status: ProjectStatus) =>
  client.project.update({ where: { id: projectId }, data: { status } });

export const softDeleteProject = (projectId: string) =>
  db.project.update({ where: { id: projectId }, data: { deletedAt: new Date() } });

export const findTitle = (projectId: string, client: Client = db) =>
  client.project.findUnique({ where: { id: projectId }, select: { title: true } });

// ── Milestones: every write is scoped by project ──

export const listMilestones = (projectId: string) =>
  db.milestone.findMany({
    where: { projectId },
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { position: "asc" }],
  });

export interface MilestoneData {
  title: string;
  description: string | null;
  dueDate: Date | null;
  status: MilestoneStatus;
}

export const insertMilestone = (client: Client, projectId: string, data: MilestoneData) =>
  client.milestone.create({
    data: { ...data, projectId, completedAt: data.status === "COMPLETED" ? new Date() : null },
  });

export async function updateMilestone(
  client: Client,
  projectId: string,
  id: string,
  data: MilestoneData,
) {
  const current = await client.milestone.findFirst({ where: { id, projectId } });
  if (!current) return false;
  const completedAt = data.status === "COMPLETED" ? (current.completedAt ?? new Date()) : null;
  await client.milestone.update({ where: { id }, data: { ...data, completedAt } });
  return true;
}

export async function deleteMilestone(client: Client, projectId: string, id: string) {
  const current = await client.milestone.findFirst({ where: { id, projectId } });
  if (!current) return null;
  await client.milestone.delete({ where: { id } });
  return current;
}

// ── Notes ──

export const listNotes = (projectId: string) =>
  db.projectNote.findMany({
    where: { projectId, deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      plainText: true,
      authorId: true,
      updatedAt: true,
      author: { select: { name: true } },
    },
  });

export const findNote = (client: Client, projectId: string, id: string) =>
  client.projectNote.findFirst({ where: { id, projectId, deletedAt: null } });

/** Stored as a rich-text document, so a richer editor needs no data migration. */
const noteContent = (body: string) => ({
  content: {
    type: "doc",
    content: body.split("\n").map((line) => ({
      type: "paragraph",
      content: line ? [{ type: "text", text: line }] : [],
    })),
  },
  plainText: body,
});

export const insertNote = (
  client: Client,
  projectId: string,
  authorId: string,
  note: { title: string; body: string },
) =>
  client.projectNote.create({
    data: { projectId, authorId, title: note.title, ...noteContent(note.body) },
  });

export const updateNote = (client: Client, id: string, note: { title: string; body: string }) =>
  client.projectNote.update({
    where: { id },
    data: { title: note.title, ...noteContent(note.body) },
  });

export const softDeleteNote = (client: Client, id: string) =>
  client.projectNote.update({ where: { id }, data: { deletedAt: new Date() } });

export const listActivity = (projectId: string) =>
  db.activityLog.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      action: true,
      changes: true,
      createdAt: true,
      actor: { select: { name: true } },
    },
  });
