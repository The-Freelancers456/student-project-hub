import "server-only";

import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { requireSession } from "@/features/auth/server/session";
import { ProjectError } from "@/features/projects/server/errors";
import type { ActionResult } from "@/lib/action-result";
import { logger } from "@/server/logger";

const INVALID: ActionResult = { ok: false, message: "Check the highlighted fields and try again." };

type User = Awaited<ReturnType<typeof requireSession>>["user"];

/**
 * Every project action: authenticate, validate, run the rule, translate
 * failures. The acting user always comes from the session, never the request.
 */
export async function act<T extends z.ZodType>(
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
    logger.error("Action failed", { userId: user.id, error: String(error) });
    return { ok: false, message: "Something went wrong. Try again." };
  }
}

export const done = (message: string, href?: string): ActionResult => ({
  ok: true,
  message,
  href,
});
