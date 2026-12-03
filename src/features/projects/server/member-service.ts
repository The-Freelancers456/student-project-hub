import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { label } from "@/features/projects/labels";
import {
  assignableRoles,
  canRemove,
  invitableRoles,
  type ProjectRole,
} from "@/features/projects/policy";
import { getMailer } from "@/server/adapters/mail";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { withinLimits } from "@/server/rate-limit";
import { invitationEmail } from "./emails";
import { forbiddenError, notFoundError, ProjectError } from "./errors";
import * as members from "./member-repository";
import { findTitle, logActivity, withProjectLock, type Client } from "./project-repository";
import { authorise } from "./project-service";

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_MEMBERS = 30;
const HOUR = 60 * 60;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export interface Person {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

const record = (tx: Client, projectId: string, actorId: string, action: string, subject?: string) =>
  logActivity(tx, { projectId, actorId, action, entityType: "member", entityId: actorId, subject });

async function assertGuideFree(tx: Client, projectId: string, role: ProjectRole) {
  if (role === "GUIDE" && (await members.countRole(tx, projectId, "GUIDE")) > 0) {
    throw new ProjectError("This project already has a guide.");
  }
}

async function assertOwnerRemains(tx: Client, projectId: string, current: ProjectRole) {
  if (current === "OWNER" && (await members.countRole(tx, projectId, "OWNER")) < 2) {
    throw new ProjectError("A project needs an owner. Make someone else an owner first.");
  }
}

export async function invite(
  inviter: Person,
  projectId: string,
  input: { email: string; role: ProjectRole },
) {
  // Authorise before counting, so outsiders cannot spend a project's allowance.
  await authorise(projectId, inviter.id, "member.manage");
  const allowed = await withinLimits(
    [`invite:user:${inviter.id}`, 20, HOUR],
    [`invite:email:${sha256(input.email)}`, 5, 24 * HOUR],
  );
  if (!allowed) throw new ProjectError("Too many invitations. Try again later.");

  const token = randomBytes(32).toString("base64url");
  const title = await withProjectLock(projectId, async (tx) => {
    const role = await authorise(projectId, inviter.id, "member.manage", tx);
    if (!invitableRoles(role).includes(input.role)) throw forbiddenError();
    if (await members.isMemberEmail(tx, projectId, input.email)) {
      throw new ProjectError("That person is already a member.");
    }
    await assertGuideFree(tx, projectId, input.role);

    // A newer invitation replaces any earlier one for the address.
    await members.revokeInvitations(tx, { projectId, email: input.email });
    const invitation = await members.insertInvitation(tx, {
      projectId,
      email: input.email,
      role: input.role,
      tokenHash: sha256(token),
      invitedById: inviter.id,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    });
    const project = (await findTitle(projectId, tx))!;
    await members.notifyInvitee(tx, input.email, project.title, invitation.id);
    await record(tx, projectId, inviter.id, "member.invited", label(input.role));
    return project.title;
  });

  try {
    await getMailer().send(
      invitationEmail({
        to: input.email,
        inviter: inviter.name,
        project: title,
        role: label(input.role),
        url: new URL(`/invitations/${token}`, getEnv().BETTER_AUTH_URL).toString(),
      }),
    );
    return { emailed: true };
  } catch (error) {
    logger.error("Invitation email failed", { projectId, error: String(error) });
    return { emailed: false };
  }
}

export async function revokeInvitation(userId: string, projectId: string, invitationId: string) {
  await withProjectLock(projectId, async (tx) => {
    await authorise(projectId, userId, "member.manage", tx);
    if (!(await members.revokeInvitations(tx, { projectId, id: invitationId }))) {
      throw notFoundError();
    }
  });
}

export const invitationsFor = async (person: Person) =>
  person.emailVerified ? members.listInvitationsFor(person.email.toLowerCase()) : [];

/** The emailed link works only for the account that owns the invited address. */
export async function invitationByToken(person: Person, token: string) {
  const invitation = await members.findInvitation({ tokenHash: sha256(token) });
  if (!invitation) return { state: "invalid" as const };
  if (!person.emailVerified || invitation.email !== person.email.toLowerCase()) {
    return { state: "other-account" as const };
  }
  return { state: "ready" as const, invitation };
}

async function ownInvitation(person: Person, invitationId: string, tx?: Client) {
  const invitation = await members.findInvitation({ id: invitationId }, tx);
  if (!person.emailVerified || invitation?.email !== person.email.toLowerCase()) {
    throw new ProjectError("This invitation is no longer available.");
  }
  return invitation;
}

export async function acceptInvitation(person: Person, invitationId: string) {
  const { projectId, project } = await ownInvitation(person, invitationId);

  await withProjectLock(projectId, async (tx) => {
    const invitation = await ownInvitation(person, invitationId, tx);
    // The inviter must still be allowed to grant this role.
    const inviter = await members.findMember(tx, projectId, invitation.invitedById);
    if (!inviter || !invitableRoles(inviter.role).includes(invitation.role)) {
      throw new ProjectError("This invitation is no longer available.");
    }
    if (!(await members.findMember(tx, projectId, person.id))) {
      await assertGuideFree(tx, projectId, invitation.role);
      if ((await members.countMembers(tx, projectId)) >= MAX_MEMBERS) {
        throw new ProjectError(`A project can have at most ${MAX_MEMBERS} members.`);
      }
      await members.addMember(tx, projectId, person.id, invitation.role);
      await record(tx, projectId, person.id, "member.joined", label(invitation.role));
    }
    await members.markAccepted(tx, invitation.id);
  });

  return project.slug;
}

export async function declineInvitation(person: Person, invitationId: string) {
  const { projectId } = await ownInvitation(person, invitationId);
  await withProjectLock(projectId, (tx) =>
    members.revokeInvitations(tx, { projectId, id: invitationId }),
  );
}

export async function changeRole(
  actorId: string,
  projectId: string,
  userId: string,
  role: ProjectRole,
) {
  await withProjectLock(projectId, async (tx) => {
    const actor = await authorise(projectId, actorId, "member.manage", tx);
    const target = await members.findMember(tx, projectId, userId);
    if (!target) throw notFoundError();
    if (!assignableRoles(actor, target.role).includes(role)) throw forbiddenError();
    if (target.role === role) return;
    await assertOwnerRemains(tx, projectId, target.role);
    await assertGuideFree(tx, projectId, role);
    await members.setRole(tx, projectId, userId, role);
    await record(
      tx,
      projectId,
      actorId,
      "member.role",
      `${target.user.name} is now ${label(role)}`,
    );
  });
}

/** Removes someone else, or leaves when `userId` is the actor. */
export async function removeMember(actorId: string, projectId: string, userId: string) {
  await withProjectLock(projectId, async (tx) => {
    const actor = await members.findMember(tx, projectId, actorId);
    const target = await members.findMember(tx, projectId, userId);
    if (!actor || !target) throw notFoundError();
    const leaving = actorId === userId;
    if (!leaving && !canRemove(actor.role, target.role)) throw forbiddenError();
    await assertOwnerRemains(tx, projectId, target.role);
    await members.deleteMember(tx, projectId, userId);
    // Invitations they sent can no longer be accepted; see acceptInvitation.
    await record(
      tx,
      projectId,
      actorId,
      leaving ? "member.left" : "member.removed",
      leaving ? undefined : target.user.name,
    );
  });
}
