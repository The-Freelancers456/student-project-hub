import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Card, CardHeader } from "@/components/ui/card";
import { DeleteProjectForm } from "@/features/projects/components/controls";
import { ProjectForm } from "@/features/projects/components/project-form";
import { can } from "@/features/projects/policy";
import { requireProject } from "@/features/projects/server/viewer";
import { toDateInput } from "@/lib/time";

export const metadata: Metadata = { title: "Project settings" };

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { project, role } = await requireProject((await params).slug);
  const edit = can(role, "project.update");
  const remove = can(role, "project.delete");
  if (!edit && !remove) notFound();

  return (
    <>
      {edit && (
        <Card>
          <CardHeader title="Project details" />
          <ProjectForm
            projectId={project.id}
            defaultValues={{
              title: project.title,
              summary: project.summary ?? "",
              problem: project.problem ?? "",
              startDate: toDateInput(project.startDate),
              dueDate: toDateInput(project.dueDate),
              repositoryUrl: project.repositoryUrl ?? "",
              technologies: project.technologies.map((item) => item.technology.name).join(", "),
            }}
          />
        </Card>
      )}
      {remove && (
        <Card>
          <CardHeader title="Delete project" description="The whole team loses access." />
          <DeleteProjectForm projectId={project.id} title={project.title} />
        </Card>
      )}
    </>
  );
}
