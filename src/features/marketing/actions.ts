"use server";

import { headers } from "next/headers";

import {
  contactSchema,
  newsletterSchema,
  newsletterTokenSchema,
} from "@/features/marketing/schemas";
import {
  cancelSubscription,
  confirmSubscription,
  requestSubscription,
  submitContactMessage,
} from "@/features/marketing/server/marketing-service";
import type { ActionResult } from "@/lib/action-result";
import { clientIp } from "@/lib/client-ip";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";

const INVALID: ActionResult = { ok: false, message: "Check the highlighted fields and try again." };
const LIMITED: ActionResult = { ok: false, message: "Too many attempts. Try again later." };
const FAILED: ActionResult = { ok: false, message: "Something went wrong. Try again." };

const requestIp = async () => clientIp(await headers(), getEnv().CLIENT_IP_HEADER);

async function guarded(name: string, run: () => Promise<ActionResult>) {
  try {
    return await run();
  } catch (error) {
    logger.error(`${name} failed`, { error: String(error) });
    return FAILED;
  }
}

export async function sendContactMessageAction(input: unknown): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return INVALID;

  const { website, ...message } = parsed.data;
  const sent: ActionResult = { ok: true, message: "Thanks. Your message has been received." };
  if (website) return sent;

  return guarded("Contact submission", async () =>
    (await submitContactMessage(message, await requestIp())) === "limited" ? LIMITED : sent,
  );
}

export async function subscribeAction(input: unknown): Promise<ActionResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) return INVALID;

  const sent: ActionResult = {
    ok: true,
    message: "Check your inbox for a confirmation link if this address is not yet subscribed.",
  };
  if (parsed.data.website) return sent;

  return guarded("Newsletter signup", async () =>
    (await requestSubscription(parsed.data.email, await requestIp())) === "limited"
      ? LIMITED
      : sent,
  );
}

async function applyToken(
  token: unknown,
  apply: (token: string) => Promise<boolean>,
  success: string,
): Promise<ActionResult> {
  const invalid: ActionResult = { ok: false, message: "This link is invalid or has expired." };
  const parsed = newsletterTokenSchema.safeParse(token);
  if (!parsed.success) return invalid;

  return guarded("Newsletter link", async () =>
    (await apply(parsed.data)) ? { ok: true, message: success } : invalid,
  );
}

export async function confirmSubscriptionAction(token: unknown) {
  return applyToken(token, confirmSubscription, "Your subscription is confirmed.");
}

export async function unsubscribeAction(token: unknown) {
  return applyToken(token, cancelSubscription, "You are unsubscribed.");
}
