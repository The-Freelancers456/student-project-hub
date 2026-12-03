import type { Metadata } from "next";

import { Card, CardHeader } from "@/components/ui/card";
import { requireProject } from "@/features/projects/server/viewer";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Project overview" };

export default async function ProjectOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { project } = await requireProject((await params).slug);
  const guide = project.members.find((member) => member.role === "GUIDE");
  const facts = [
    ["Guide", guide?.user.name ?? "Not assigned"],
    ["Team size", String(project.members.length)],
    ["Start date", project.startDate ? formatDate(project.startDate) : "Not set"],
    ["Submission date", project.dueDate ? formatDate(project.dueDate) : "Not set"],
  ];

  return (
    <>
      <Card>
        <CardHeader title="About" />
        <div className="space-y-4 text-sm">
          <p className="break-words">{project.summary ?? "No summary yet."}</p>
          {project.problem && (
            <div>
              <h3 className="mb-1 font-medium">Problem statement</h3>
              <p className="break-words whitespace-pre-wrap text-muted-foreground">
                {project.problem}
              </p>
            </div>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Details" />
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {facts.map(([term, value]) => (
            <div key={term}>
              <dt className="text-xs text-muted-foreground">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Repository</dt>
            <dd className="break-all">
              {project.repositoryUrl ? (
                <a
                  href={project.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {project.repositoryUrl}
                </a>
              ) : (
                "Not linked"
              )}
            </dd>
          </div>
        </dl>
        {project.technologies.length > 0 && (
          <ul aria-label="Technology stack" className="mt-4 flex flex-wrap gap-1.5">
            {project.technologies.map(({ technology }) => (
              <li key={technology.name} className="rounded-md bg-muted px-2 py-1 text-xs">
                {technology.name}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
