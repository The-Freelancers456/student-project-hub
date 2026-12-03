import type { MetadataRoute } from "next";

import { getEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getEnv().BETTER_AUTH_URL;
  return ["/", "/privacy"].map((path) => ({ url: new URL(path, base).toString() }));
}
