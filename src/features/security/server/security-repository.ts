import "server-only";

import { db } from "@/server/db";

/** Session tokens are credentials, so they are never selected here. */
export function listActiveSessions(userId: string) {
  return db.session.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    select: { id: true, userAgent: true, ipAddress: true, createdAt: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

/** Scoped by owner: another user's session ID matches nothing. */
export async function deleteSession(userId: string, sessionId: string) {
  const { count } = await db.session.deleteMany({ where: { id: sessionId, userId } });
  return count > 0;
}

export async function deleteOtherSessions(userId: string, currentSessionId: string) {
  const { count } = await db.session.deleteMany({
    where: { userId, id: { not: currentSessionId } },
  });
  return count;
}

export async function listSignInMethods(userId: string) {
  const accounts = await db.account.findMany({
    where: { userId },
    select: { providerId: true },
  });
  return accounts.map((account) => account.providerId);
}
