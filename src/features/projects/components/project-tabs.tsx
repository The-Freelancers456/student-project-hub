"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export function ProjectTabs({ slug, showSettings }: { slug: string; showSettings: boolean }) {
  const pathname = usePathname();
  const base = `/projects/${slug}`;
  const tabs = [
    ["", "Overview"],
    ["/tasks", "Tasks"],
    ["/timeline", "Timeline"],
    ["/members", "Members"],
    ["/notes", "Notes"],
    ["/history", "History"],
    ...(showSettings ? [["/settings", "Settings"]] : []),
  ] as const;

  return (
    <nav aria-label="Project" className="flex gap-1 overflow-x-auto border-b pb-px">
      {tabs.map(([path, name]) => {
        const href = `${base}${path}`;
        const active = pathname === href || (path !== "" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={name}
            href={href!}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-2 px-3 py-2 text-sm whitespace-nowrap focus-visible:-outline-offset-2",
              active
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
