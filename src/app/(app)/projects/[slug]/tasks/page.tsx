import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { can } from "@/features/projects/policy";
import { listMilestones } from "@/features/projects/server/project-repository";
import { requireProject } from "@/features/projects/server/viewer";
import { Board } from "@/features/tasks/components/board";
import { describeTask, isOverdue } from "@/features/tasks/components/describe";
import { TaskForm } from "@/features/tasks/components/task-form";
import { filterHref, Toolbar } from "@/features/tasks/components/toolbar";
import { CalendarView, ListView, TimelineView } from "@/features/tasks/components/views";
import { VIEWS } from "@/features/tasks/constants";
import { applyFilter, parseFilter } from "@/features/tasks/filters";
import { byRank } from "@/features/tasks/ordering";
import { listTasks } from "@/features/tasks/server/task-repository";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { dateKey } from "@/lib/time";
import { getTimeZone } from "@/server/time-zone";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: SearchParams;
}) {
  const { project, role } = await requireProject((await params).slug);
  const query = Object.fromEntries(
    Object.entries(await searchParams).map(([key, value]) => [key, firstParam(value)]),
  );
  const view = VIEWS.find((item) => item === query.view) ?? "board";
  const filter = parseFilter(query);
  const [all, milestones, timeZone] = await Promise.all([
    listTasks(project.id),
    listMilestones(project.id),
    getTimeZone(),
  ]);

  const now = new Date();
  const base = `/projects/${project.slug}/tasks`;
  const tasks = applyFilter(all, filter);
  const members = project.members.map((member) => ({ id: member.userId, name: member.user.name }));
  const editable = can(role, "task.write");
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(query.month ?? "")
    ? query.month!
    : dateKey(now, timeZone).slice(0, 7);
  const props = { tasks, base, timeZone, now };

  return (
    <>
      {editable && (
        <details className="rounded-2xl glass px-5 py-3">
          <summary className="cursor-pointer rounded-sm font-medium">New task</summary>
          <Card className="mt-3 border-0 bg-transparent p-0 shadow-none backdrop-blur-none">
            <TaskForm
              projectId={project.id}
              members={members}
              milestones={milestones.map((item) => ({ id: item.id, name: item.title }))}
            />
          </Card>
        </details>
      )}
      <Toolbar base={base} view={view} filter={filter} members={members} />
      {view === "board" && (
        <Board
          projectId={project.id}
          editable={editable}
          cards={[...tasks].sort(byRank).map((task) => ({
            id: task.id,
            title: task.title,
            href: `${base}/${task.number}`,
            status: task.status,
            meta: describeTask(task, timeZone, now),
            overdue: isOverdue(task, now),
          }))}
        />
      )}
      {view === "list" && <ListView {...props} />}
      {view === "calendar" && (
        <CalendarView
          {...props}
          month={month}
          hrefFor={(next) => filterHref(base, "calendar", filter, next)}
        />
      )}
      {view === "timeline" && <TimelineView {...props} />}
    </>
  );
}
