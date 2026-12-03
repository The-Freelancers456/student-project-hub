import { AlarmClock, CircleCheckBig, FolderKanban, ListTodo, Rocket } from "lucide-react";
import Link from "next/link";

import { dueLabel, humanise, progress } from "@/features/dashboard/metrics";
import type { DashboardData } from "@/features/dashboard/server/dashboard-repository";
import { dateKey, formatDay } from "@/lib/time";
import { EmptyState, Panel } from "./panel";

export function StatTiles({ stats }: { stats: DashboardData["stats"] }) {
  const tiles = [
    { label: "Projects", value: stats.projects, icon: FolderKanban },
    { label: "My open tasks", value: stats.open, icon: ListTodo },
    { label: "Overdue", value: stats.overdue, icon: AlarmClock },
    { label: "Done in 7 days", value: stats.completedThisWeek, icon: CircleCheckBig },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(({ label, value, icon: Icon }) => (
        <div key={label} className="rounded-2xl glass p-4">
          <dt className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            {label}
            <Icon className="size-4" aria-hidden />
          </dt>
          <dd className="mt-1 text-3xl font-semibold tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CurrentProject({
  data,
  today,
  className,
}: {
  data: DashboardData;
  today: string;
  className?: string;
}) {
  const { project } = data;
  if (!project) {
    return (
      <Panel title="Current project" className={className}>
        <EmptyState icon={Rocket}>
          You are not part of a project yet.{" "}
          <Link href="/projects/new" className="font-medium text-foreground underline">
            Create one
          </Link>{" "}
          or accept an invitation.
        </EmptyState>
      </Panel>
    );
  }

  const { done, total, percent } = progress(data.statusCounts);
  // Date-only columns are calendar days, so they are read in UTC.
  const due = project.dueDate && dateKey(project.dueDate, "UTC");
  const milestone = project.milestones[0];

  return (
    <Panel title="Current project" className={className}>
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">
              <Link href={`/projects/${project.slug}`} className="rounded-sm hover:underline">
                {project.title}
              </Link>
            </h3>
            <span className="rounded-full border px-2.5 py-0.5 text-xs">
              {humanise(project.status)}
            </span>
          </div>
          {project.summary && <p className="text-sm text-muted-foreground">{project.summary}</p>}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Progress</span>
            <span className="text-muted-foreground">
              {done} of {total} tasks · {percent}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Project progress"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-chart" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Submission</dt>
            <dd>
              {due && project.dueDate
                ? `${formatDay(project.dueDate, "UTC")} · ${dueLabel(due, today)}`
                : "No date set"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Next milestone</dt>
            <dd>
              {milestone
                ? `${milestone.title}${milestone.dueDate ? ` · ${formatDay(milestone.dueDate, "UTC")}` : ""}`
                : "None planned"}
            </dd>
          </div>
        </dl>

        {project.technologies.length > 0 && (
          <ul aria-label="Technology stack" className="flex flex-wrap gap-1.5">
            {project.technologies.map(({ technology }) => (
              <li key={technology.name} className="rounded-md bg-muted px-2 py-1 text-xs">
                {technology.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
