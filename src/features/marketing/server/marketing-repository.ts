import "server-only";

import { db } from "@/server/db";

export const createContactMessage = (data: { name: string; email: string; message: string }) =>
  db.contactMessage.create({ data, select: { id: true } });

export const findSubscriberByEmail = (email: string) =>
  db.newsletterSubscriber.findUnique({
    where: { email },
    select: { confirmedAt: true, unsubscribedAt: true },
  });

/** Starts (or restarts) an unconfirmed subscription with a fresh token. */
export function savePendingSubscriber(email: string, tokenHash: string) {
  const pending = { tokenHash, confirmedAt: null, unsubscribedAt: null, createdAt: new Date() };
  return db.newsletterSubscriber.upsert({
    where: { email },
    create: { email, ...pending },
    update: pending,
  });
}

export async function confirmSubscriber(tokenHash: string, requestedAfter: Date) {
  const { count } = await db.newsletterSubscriber.updateMany({
    where: {
      tokenHash,
      unsubscribedAt: null,
      OR: [{ confirmedAt: { not: null } }, { createdAt: { gte: requestedAfter } }],
    },
    data: { confirmedAt: new Date() },
  });
  return count === 1;
}

export async function unsubscribeSubscriber(tokenHash: string) {
  const { count } = await db.newsletterSubscriber.updateMany({
    where: { tokenHash },
    data: { unsubscribedAt: new Date() },
  });
  return count === 1;
}
