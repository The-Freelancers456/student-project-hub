"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { navSections } from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";

export function SidebarNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {navSections.map((section) => (
        <div key={section.title}>
          {collapsed ? (
            <div className="mx-2 mb-2 h-px bg-border" aria-hidden />
          ) : (
            <p className="mb-2 px-3 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
              {section.title}
            </p>
          )}
          <ul className="space-y-1">
            {section.links.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? label : undefined}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-xl px-2 text-sm transition-colors",
                      collapsed && "justify-center",
                      active
                        ? "bg-primary/10 font-medium text-foreground ring-1 ring-primary/20 dark:bg-primary/20 dark:ring-primary/35"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {active && (
                      <span
                        className="absolute top-2.5 -left-3 h-5 w-1 rounded-r-full bg-primary"
                        aria-hidden
                      />
                    )}
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-lg transition-colors",
                        active
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                          : "group-hover:bg-background",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
