import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { TimeZoneSync } from "@/components/time-zone-sync";
import { requireSession } from "@/features/auth/server/session";
import { SIDEBAR_COLLAPSED, SIDEBAR_COOKIE } from "@/lib/sidebar";
import { TIME_ZONE_COOKIE } from "@/lib/time";

export const metadata: Metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user } = await requireSession();
  const cookieStore = await cookies();
  const collapsed = cookieStore.get(SIDEBAR_COOKIE)?.value === SIDEBAR_COLLAPSED;

  return (
    <AppShell user={{ name: user.name, email: user.email }} defaultCollapsed={collapsed}>
      <TimeZoneSync current={cookieStore.get(TIME_ZONE_COOKIE)?.value} />
      {children}
    </AppShell>
  );
}
