import { randomUUID } from "node:crypto";

import { db } from "@/server/db";

/**
 * Counts a hit in a fixed window and reports whether it is within the limit.
 * One atomic statement, so concurrent requests cannot slip past.
 */
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number) {
  const now = Date.now();
  const windowStart = now - windowSeconds * 1000;
  const rows = await db.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."lastRequest" <= ${windowStart}
        THEN 1 ELSE "RateLimit"."count" + 1 END,
      "lastRequest" = CASE WHEN "RateLimit"."lastRequest" <= ${windowStart}
        THEN ${now} ELSE "RateLimit"."lastRequest" END
    RETURNING "count"`;
  return rows[0]!.count <= limit;
}
