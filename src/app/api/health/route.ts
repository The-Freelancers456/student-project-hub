import { NextResponse } from "next/server";

import { db } from "@/server/db";
import { logger } from "@/server/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    logger.error("Health check failed", { error: String(error) });
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
