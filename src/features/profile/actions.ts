"use server";

import { revalidatePath } from "next/cache";

import { requireSession } from "@/features/auth/server/session";
import { profileSchema, toProfileData } from "@/features/profile/schemas";
import { saveProfile } from "@/features/profile/server/profile-repository";
import type { ActionResult } from "@/lib/action-result";
import { logger } from "@/server/logger";

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  // The user ID comes from the session, never from the request body.
  const { user } = await requireSession();

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Check the highlighted fields and try again." };
  }

  try {
    await saveProfile(user.id, toProfileData(parsed.data));
  } catch (error) {
    logger.error("Profile update failed", { userId: user.id, error: String(error) });
    return { ok: false, message: "Your profile could not be saved. Try again." };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}
