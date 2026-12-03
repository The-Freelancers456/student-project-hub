import { Milestone } from "lucide-react";
import type { Metadata } from "next";

import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/components/panel";
import { DeleteMilestone } from "@/features/projects/components/item-actions";
import { MilestoneForm } from "@/features/projects/components/item-forms";
import { label } from "@/features/projects/labels";
import { can } from "@/features/projects/policy";
import { listMilestones } from "@/features/projects/server/project-repository";
import { requireProject } from "@/features/projects/server/viewer";
import { formatDate, toDateInput } from "@/lib/time";

export const metadata: Metadata = { title: "Timeline" };

export default async function TimelinePage({ params }: { params: Promise<{ slug: string }> }) {
  const { project, role } = await requireProject((await params).slug);
  const milestones = await listMilestones(project.id);
  const manage = can(role, "milestone.manage");

  return (
    <>
      <Card>
        <CardHeader title="Milestones" />
        {milestones.length === 0 ? (
          <EmptyState icon={Milestone}>No milestones yet.</EmptyState>
        ) : (
          <ol className="ml-2 space-y-6 border-l pl-5">
            {milestones.map((item) => (
              <li key={item.id} className="relative space-y-1">
                <span
                  aria-hidden
                  className={`absolute top-1.5 -left-[1.625rem] size-2.5 rounded-full border-2 border-chart ${item.status === "COMPLETED" ? "bg-chart" : "bg-background"}`}
                />
                <h3 className="font-medium break-words">{item.title}</h3>
                <p className="text-xs text-muted-foreground">
                  {item.dueDate ? formatDate(item.dueDate) : "No date"} · {label(item.status)}
                </p>
                {item.description && <p className="text-sm break-words">{item.description}</p>}
                {manage && (
                  <div className="flex flex-wrap items-start gap-3 pt-1">
                    <details className="min-w-0">
                      <summary className="w-fit cursor-pointer rounded-sm text-sm underline">
                        Edit {item.title}
                      </summary>
                      <div className="mt-3">
                        <MilestoneForm
                          key={item.id}
                          projectId={project.id}
                          milestoneId={item.id}
                          defaultValues={{
                            title: item.title,
                            description: item.description ?? "",
                            dueDate: toDateInput(item.dueDate),
                            status: item.status,
                          }}
                        />
                      </div>
                    </details>
                    <DeleteMilestone projectId={project.id} itemId={item.id} name={item.title} />
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </Card>
      {manage && (
        <Card>
          <CardHeader title="Add a milestone" />
          <MilestoneForm projectId={project.id} />
        </Card>
      )}
    </>
  );
}
