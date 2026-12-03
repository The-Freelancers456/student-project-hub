import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getSession } from "@/features/auth/server/session";
import { SiteFooter } from "@/features/marketing/components/site-footer";
import { SiteHeader } from "@/features/marketing/components/site-header";
import { APP_NAME } from "@/lib/constants";
import { getEnv } from "@/server/env";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(getEnv().BETTER_AUTH_URL),
    openGraph: { type: "website", siteName: APP_NAME },
    twitter: { card: "summary_large_image" },
  };
}

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader signedIn={Boolean(session)} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
