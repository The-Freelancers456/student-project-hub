import "server-only";

import type { ProjectRole } from "@/generated/prisma/enums";
import type { Client } from "@/features/projects/server/project-repository";
import { db } from "@/server/db";

export const countRole = (client: Client, projectId: string, role: ProjectRole) =>
  client.projectMember.count({ where: { projectId, role } });

export const countMembers = (client: Client, projectId: string) =>
  client.projectMember.count({ where: { projectId } });

export const findMember = (client: Client, projectId: string, userId: string) =>
  client.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { role: true, user: { select: { name: true } } },
  });

export const isMemberEmail = async (client: Client, projectId: string, email: string) =>
  (await client.projectMember.count({ where: { projectId, user: { email } } })) > 0;

export const addMember = (client: Client, projectId: string, userId: string, role: ProjectRole) =>
  client.projectMember.create({ data: { projectId, userId, role } });

export const setRole = (client: Client, projectId: string, userId: string, role: ProjectRole) =>
  client.projectMember.update({
    where: { projectId_userId: { projectId, userId } },
    data: { role },
  });

/** Also drops the person's task assignments in the project. */
export async function deleteMember(client: Client, projectId: string, userId: string) {
  await client.taskAssignee.deleteMany({ where: { userId, task: { projectId } } });
  await client.projectMember.delete({ where: { projectId_userId: { projectId, userId } } });
}

const pending = () => ({
  acceptedAt: null,
  revokedAt: null,
  expiresAt: { gt: new Date() },
  project: { deletedAt: null },
});

const invitationView = {
  id: true,
  projectId: true,
  email: true,
  role: true,
  invitedById: true,
  expiresAt: true,
  project: { select: { title: true, slug: true } },
  invitedBy: { select: { name: true } },
} as const;

export const listProjectInvitations = (projectId: string) =>
  db.invitation.findMany({
    where: { projectId, ...pending() },
    orderBy: { createdAt: "desc" },
    select: { id: true, email: true, role: true, expiresAt: true },
  });

export const listInvitationsFor = (email: string) =>
  db.invitation.findMany({
    where: { email, ...pending() },
    orderBy: { createdAt: "desc" },
    select: invitationView,
  });

export const findInvitation = (
  where: { id: string } | { tokenHash: string },
  client: Client = db,
) => client.invitation.findFirst({ where: { ...where, ...pending() }, select: invitationView });

export const revokeInvitations = async (
  client: Client,
  where: { projectId: string; id?: string; email?: string },
) =>
  (
    await client.invitation.updateMany({
      where: { ...where, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  ).count;

export const insertInvitation = (
  client: Client,
  data: {
    projectId: string;
    email: string;
    role: ProjectRole;
    tokenHash: string;
    invitedById: string;
    expiresAt: Date;
  },
) => client.invitation.create({ data, select: { id: true } });

export const markAccepted = (client: Client, id: string) =>
  client.invitation.update({ where: { id }, data: { acceptedAt: new Date() } });

/** In-app notice for invitees who already have an account. */
export async function notifyInvitee(
  client: Client,
  email: string,
  projectTitle: string,
  id: string,
) {
  const user = await client.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return;
  await client.notification.create({
    data: {
      userId: user.id,
      type: "INVITATION",
      title: `You are invited to ${projectTitle}`,
      href: "/invitations",
      dedupeKey: `invitation:${id}`,
    },
  });
}
