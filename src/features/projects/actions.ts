"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { requireSession } from "@/features/auth/server/session";
import {
  idSchema,
  inviteSchema,
  itemSchema,
  memberSchema,
  milestoneSchema,
  noteSchema,
  projectSchema,
  projectStatusSchema,
  roleChangeSchema,
  toProjectData,
} from "@/features/projects/schemas";
import { ProjectError } from "@/features/projects/server/errors";
import * as members from "@/features/projects/server/member-service";
import * as projects from "@/features/projects/server/project-service";
import type { ActionResult } from "@/lib/action-result";
import { logger } from "@/server/logger";

const INVALID: ActionResult = { ok: false, message: "Check the highlighted fields and try again." };

type User = Awaited<ReturnType<typeof requireSession>>["user"];

/**
 * Every action: authenticate, validate, run the rule, translate failures. The
 * acting user always comes from the session, never from the request.
 */
async function act<T extends z.ZodType>(
  schema: T,
  input: unknown,
  run: (user: User, data: z.output<T>) => Promise<ActionResult>,
): Promise<ActionResult> {
  const { user } = await requireSession();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return INVALID;

  try {
    const result = await run(user, parsed.data);
    revalidatePath("/", "layout");
    return result;
  } catch (error) {
    if (error instanceof ProjectError) return { ok: false, message: error.message };
    logger.error("Project action failed", { userId: user.id, error: String(error) });
    return { ok: false, message: "Something went wrong. Try again." };
  }
}

const done = (message: string, href?: string): ActionResult => ({ ok: true, message, href });

const parseId = (value: unknown) => idSchema.parse(value);

const milestoneData = (input: z.output<typeof milestoneSchema>) => ({
  title: input.title,
  description: input.description || null,
  status: input.status,
  dueDate: input.dueDate ? new Date(`${input.dueDate}T00:00:00Z`) : null,
});

export async function createProjectAction(input: unknown) {
  return act(projectSchema, input, async (user, data) => {
    const project = await projects.createProject(user.id, toProjectData(data));
    return done("Project created.", `/projects/${project.slug}`);
  });
}

export async function updateProjectAction(projectId: string, input: unknown) {
  return act(projectSchema, input, async (user, data) => {
    await projects.editProject(user.id, parseId(projectId), toProjectData(data));
    return done("Project saved.");
  });
}

export async function changeStatusAction(input: unknown) {
  return act(projectStatusSchema, input, async (user, data) => {
    await projects.changeStatus(user.id, data.projectId, data.status);
    return done("Status updated.");
  });
}

export async function deleteProjectAction(projectId: string, confirmation: string) {
  return act(idSchema, projectId, async (user, id) => {
    await projects.deleteProject(user.id, id, String(confirmation));
    return done("Project deleted.", "/projects");
  });
}

export async function saveMilestoneAction(
  projectId: string,
  milestoneId: string | null,
  input: unknown,
) {
  return act(milestoneSchema, input, async (user, data) => {
    if (milestoneId) {
      await projects.editMilestone(
        user.id,
        parseId(projectId),
        parseId(milestoneId),
        milestoneData(data),
      );
      return done("Milestone saved.");
    }
    await projects.addMilestone(user.id, parseId(projectId), milestoneData(data));
    return done("Milestone added.");
  });
}

export async function deleteMilestoneAction(input: unknown) {
  return act(itemSchema, input, async (user, data) => {
    await projects.removeMilestone(user.id, data.projectId, data.itemId);
    return done("Milestone deleted.");
  });
}

export async function saveNoteAction(projectId: string, noteId: string | null, input: unknown) {
  return act(noteSchema, input, async (user, data) => {
    if (noteId) {
      await projects.editNote(user.id, parseId(projectId), parseId(noteId), data);
      return done("Note saved.");
    }
    await projects.addNote(user.id, parseId(projectId), data);
    return done("Note added.");
  });
}

export async function deleteNoteAction(input: unknown) {
  return act(itemSchema, input, async (user, data) => {
    await projects.removeNote(user.id, data.projectId, data.itemId);
    return done("Note deleted.");
  });
}

export async function inviteAction(projectId: string, input: unknown) {
  return act(inviteSchema, input, async (user, data) => {
    const { emailed } = await members.invite(user, parseId(projectId), data);
    return done(
      emailed
        ? "Invitation sent."
        : "Invitation created, but the email failed. They can accept it after signing in.",
    );
  });
}

export async function revokeInvitationAction(input: unknown) {
  return act(itemSchema, input, async (user, data) => {
    await members.revokeInvitation(user.id, data.projectId, data.itemId);
    return done("Invitation revoked.");
  });
}

export async function acceptInvitationAction(invitationId: string) {
  return act(idSchema, invitationId, async (user, id) => {
    const slug = await members.acceptInvitation(user, id);
    return done("You joined the project.", `/projects/${slug}`);
  });
}

export async function declineInvitationAction(invitationId: string) {
  return act(idSchema, invitationId, async (user, id) => {
    await members.declineInvitation(user, id);
    return done("Invitation declined.", "/invitations");
  });
}

export async function changeRoleAction(input: unknown) {
  return act(roleChangeSchema, input, async (user, data) => {
    await members.changeRole(user.id, data.projectId, data.userId, data.role);
    return done("Role updated.");
  });
}

export async function removeMemberAction(input: unknown) {
  return act(memberSchema, input, async (user, data) => {
    await members.removeMember(user.id, data.projectId, data.userId);
    return data.userId === user.id
      ? done("You left the project.", "/projects")
      : done("Member removed.");
  });
}
