"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireSession } from "@/features/auth/server/session";
import { deleteOtherSessions, deleteSession } from "@/features/security/server/security-repository";
import type { ActionResult } from "@/lib/action-result";

const sessionId = z.string().min(1).max(64);

export async function revokeSessionAction(input: unknown): Promise<ActionResult> {
  const { user, session } = await requireSession();
  const parsed = sessionId.safeParse(input);
  if (!parsed.success || parsed.data === session.id) {
    return { ok: false, message: "That session cannot be revoked here." };
  }

  const removed = await deleteSession(user.id, parsed.data);
  revalidatePath("/settings/sessions");
  return removed
    ? { ok: true, message: "Session revoked." }
    : { ok: false, message: "That session no longer exists." };
}

export async function revokeOtherSessionsAction(): Promise<ActionResult> {
  const { user, session } = await requireSession();
  const count = await deleteOtherSessions(user.id, session.id);
  revalidatePath("/settings/sessions");
  return { ok: true, message: count === 1 ? "1 session revoked." : `${count} sessions revoked.` };
}
