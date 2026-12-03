"use client";

import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState, type ReactNode } from "react";

import { Brand, BrandMark } from "@/components/brand";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserAvatar } from "@/components/layout/user-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { HOME_PATH } from "@/lib/constants";
import { SIDEBAR_COLLAPSED, SIDEBAR_COOKIE } from "@/lib/sidebar";
import { cn } from "@/lib/utils";

interface ShellUser {
  name: string;
  email: string;
}

function AccountPanel({ user, collapsed = false }: { user: ShellUser; collapsed?: boolean }) {
  return (
    <div className="border-t p-3">
      <div
        className={cn(
          "flex items-center gap-3",
          collapsed ? "flex-col" : "rounded-xl border bg-background/50 p-2",
        )}
      >
        <UserAvatar name={user.name} />
        <div className={collapsed ? "sr-only" : "min-w-0 flex-1"}>
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground" title={user.email}>
            {user.email}
          </p>
        </div>
        <SignOutButton />
      </div>
    </div>
  );
}

function MobileHeader({ user }: { user: ShellUser }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-x-0 border-t-0 glass px-3 py-2.5 md:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button variant="ghost" size="icon" aria-label="Open menu">
            <Menu aria-hidden />
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col border-r bg-popover shadow-2xl data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left"
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <div className="flex h-16 items-center justify-between border-b px-4">
              <Brand href={HOME_PATH} />
              <Dialog.Close asChild>
                <Button variant="ghost" size="icon" aria-label="Close menu">
                  <X aria-hidden />
                </Button>
              </Dialog.Close>
            </div>
            <SidebarNav onNavigate={() => setOpen(false)} />
            <AccountPanel user={user} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Brand href={HOME_PATH} />
      <ThemeToggle />
    </header>
  );
}

export function AppShell({
  user,
  defaultCollapsed,
  children,
}: {
  user: ShellUser;
  defaultCollapsed: boolean;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  useEffect(() => {
    const value = collapsed ? SIDEBAR_COLLAPSED : "expanded";
    document.cookie = `${SIDEBAR_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
  }, [collapsed]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName);
      if (!typing && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setCollapsed((current) => !current);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="min-h-dvh md:flex">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-y-0 border-l-0 glass transition-[width] duration-200 md:flex",
          collapsed ? "w-[4.75rem]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b px-4",
            collapsed ? "justify-center" : "justify-between",
          )}
        >
          {!collapsed && <Brand href={HOME_PATH} />}
          {collapsed && <BrandMark />}
        </div>
        <SidebarNav collapsed={collapsed} />
        <div
          className={cn(
            "flex items-center gap-1 px-3 pb-2",
            collapsed ? "flex-col" : "justify-between",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title="Toggle sidebar (Ctrl or ⌘ + B)"
            onClick={() => setCollapsed((current) => !current)}
          >
            <ToggleIcon aria-hidden />
          </Button>
          <ThemeToggle />
        </div>
        <AccountPanel user={user} collapsed={collapsed} />
      </aside>
      <div className="min-w-0 flex-1">
        <MobileHeader user={user} />
        <main id="main" className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
