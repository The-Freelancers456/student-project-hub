import { FolderKanban, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/features/auth/server/session";
import { EmptyState } from "@/features/dashboard/components/panel";
import { InvitationList } from "@/features/projects/components/invitation-list";
import { label } from "@/features/projects/labels";
import { invitationsFor } from "@/features/projects/server/member-service";
import { listProjects } from "@/features/projects/server/project-repository";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const { user } = await requireSession();
  const [projects, invitations] = await Promise.all([listProjects(user.id), invitationsFor(user)]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader title="Projects" description="Projects you belong to." />
        <Button asChild>
          <Link href="/projects/new">
            <Plus aria-hidden />
            New project
          </Link>
        </Button>
      </div>

      {invitations.length > 0 && (
        <section aria-labelledby="pending-invitations" className="space-y-3">
          <h2 id="pending-invitations" className="font-semibold">
            Pending invitations
          </h2>
          <InvitationList invitations={invitations} />
        </section>
      )}

      {projects.length === 0 ? (
        <EmptyState icon={FolderKanban}>
          No projects yet. Create one, or ask your team to invite you.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id} className="relative min-w-0 rounded-2xl glass p-5">
              <h2 className="truncate font-semibold">
                {/* The stretched link makes the whole card clickable. */}
                <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0">
                  {project.title}
                </Link>
              </h2>
              <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                {project.summary ?? "No summary yet."}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                {label(project.status)} · {label(project.members[0]!.role)} ·{" "}
                {project._count.members} member{project._count.members === 1 ? "" : "s"}
                {project.dueDate && ` · Due ${formatDate(project.dueDate)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
