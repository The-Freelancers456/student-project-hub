import "server-only";

import { createHash, randomBytes } from "node:crypto";

import {
  confirmSubscriber,
  createContactMessage,
  findSubscriberByEmail,
  savePendingSubscriber,
  unsubscribeSubscriber,
} from "@/features/marketing/server/marketing-repository";
import { contactNotificationEmail, newsletterConfirmationEmail } from "./emails";
import { getMailer } from "@/server/adapters/mail";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { withinLimits } from "@/server/rate-limit";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
const CONFIRMATION_TTL_MS = 7 * DAY * 1000;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type SubmissionOutcome = "accepted" | "limited";

export async function submitContactMessage(
  input: { name: string; email: string; message: string },
  ip: string,
): Promise<SubmissionOutcome> {
  // The shared limit holds even if the client IP header is forged.
  if (!(await withinLimits([`contact:ip:${ip}`, 5, HOUR], ["contact:all", 100, HOUR]))) {
    return "limited";
  }

  await createContactMessage(input);

  const inbox = getEnv().CONTACT_INBOX;
  if (inbox) {
    try {
      await getMailer().send(contactNotificationEmail({ to: inbox, ...input }));
    } catch (error) {
      // The message is already stored, so the visitor's submission succeeded.
      logger.error("Contact notification failed", { error: String(error) });
    }
  }
  return "accepted";
}

/**
 * Double opt-in. The outcome never reveals whether an address is already
 * subscribed.
 */
export async function requestSubscription(email: string, ip: string): Promise<SubmissionOutcome> {
  if (!(await withinLimits([`newsletter:ip:${ip}`, 5, HOUR], ["newsletter:all", 200, HOUR]))) {
    return "limited";
  }
  // Stops the form being used to flood someone's inbox.
  if (!(await withinLimits([`newsletter:email:${sha256(email)}`, 3, DAY]))) return "accepted";

  const existing = await findSubscriberByEmail(email);
  if (existing?.confirmedAt && !existing.unsubscribedAt) return "accepted";

  const token = randomBytes(32).toString("base64url");
  await savePendingSubscriber(email, sha256(token));

  const base = getEnv().BETTER_AUTH_URL;
  await getMailer().send(
    newsletterConfirmationEmail({
      to: email,
      confirmUrl: new URL(`/newsletter/confirm?token=${token}`, base).toString(),
      unsubscribeUrl: new URL(`/newsletter/unsubscribe?token=${token}`, base).toString(),
    }),
  );
  return "accepted";
}

export const confirmSubscription = (token: string) =>
  confirmSubscriber(sha256(token), new Date(Date.now() - CONFIRMATION_TTL_MS));

export const cancelSubscription = (token: string) => unsubscribeSubscriber(sha256(token));
