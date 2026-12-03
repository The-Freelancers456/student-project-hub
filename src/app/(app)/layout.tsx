import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { NavLinks } from "@/components/layout/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireSession } from "@/features/auth/server/session";
import { HOME_PATH } from "@/lib/constants";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user } = await requireSession();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-x-0 border-t-0 glass px-4 py-3">
        <Brand href={HOME_PATH} />
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">{user.email}</span>
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-6 p-4 md:grid-cols-[13rem_1fr] md:p-6">
        <aside>
          <NavLinks />
        </aside>
        <main id="main" className="min-w-0 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
