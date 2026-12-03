import type { ReactNode } from "react";

import { StatusSelect } from "@/features/projects/components/controls";
import { ProjectTabs } from "@/features/projects/components/project-tabs";
import { label } from "@/features/projects/labels";
import { can } from "@/features/projects/policy";
import { requireProject } from "@/features/projects/server/viewer";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { project, role } = await requireProject((await params).slug);

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{project.title}</h1>
          <p className="text-sm text-muted-foreground">Your role: {label(role)}</p>
        </div>
        {can(role, "project.status") ? (
          <StatusSelect projectId={project.id} status={project.status} />
        ) : (
          <span className="rounded-full border px-3 py-1 text-sm">{label(project.status)}</span>
        )}
      </header>
      <ProjectTabs
        slug={project.slug}
        showSettings={can(role, "project.update") || can(role, "project.delete")}
      />
      {children}
    </>
  );
}
