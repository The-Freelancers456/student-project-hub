import "server-only";

import { getEnv } from "@/server/env";
import { consumeRateLimit } from "@/server/rate-limit-repository";

export type RateRule = [key: string, limit: number, windowSeconds: number];

/** Rules run in order, so a blocked caller does not use up a shared allowance. */
export async function withinLimits(...rules: RateRule[]) {
  if (getEnv().AUTH_RATE_LIMIT === "off") return true;
  for (const [key, limit, window] of rules) {
    if (!(await consumeRateLimit(`public:${key}`, limit, window))) return false;
  }
  return true;
}
