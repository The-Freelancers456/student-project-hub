import { parseEnv, type Env } from "@/server/env.schema";

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
