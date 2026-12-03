import type { MetadataRoute } from "next";

import { getEnv } from "@/server/env";

// The public URL is only known at run time, not when the image is built.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/settings", "/projects", "/invitations"],
    },
    sitemap: new URL("/sitemap.xml", getEnv().BETTER_AUTH_URL).toString(),
  };
}
