import "server-only";

import { cookies } from "next/headers";

import { resolveTimeZone, TIME_ZONE_COOKIE } from "@/lib/time";

export const getTimeZone = async () =>
  resolveTimeZone((await cookies()).get(TIME_ZONE_COOKIE)?.value);
