import { ChevronLeft, ChevronRight, ListChecks } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { monthGrid } from "@/features/dashboard/metrics";
import { EmptyState } from "@/features/dashboard/components/panel";
import { label } from "@/features/projects/labels";
import type { TaskSummary } from "@/features/tasks/server/task-repository";
import { dateKey, daysBetween, formatDay } from "@/lib/time";
import { cn } from "@/lib/utils";
import { describeTask, isOverdue } from "./describe";

interface ViewProps {
  tasks: TaskSummary[];
  base: string;
  timeZone: string;
  now: Date;
}

export function ListView({ tasks, base, timeZone, now }: ViewProps) {
  if (tasks.length === 0) return <EmptyState icon={ListChecks}>No tasks to show.</EmptyState>;
  return (
    <ul className="divide-y rounded-2xl glass px-4">
      {tasks.map((task) => (
        <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0">
            <Link href={`${base}/${task.number}`} className="rounded-sm font-medium break-words">
              {task.title}
            </Link>
            <p
              className={cn(
                "text-xs",
                isOverdue(task, now) ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {describeTask(task, timeZone, now)}
            </p>
          </div>
          <span className="rounded-full border px-2.5 py-0.5 text-xs">{label(task.status)}</span>
        </li>
      ))}
    </ul>
  );
}

const shiftMonth = (month: string, by: number) => {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 7);
};

export function CalendarView({
  tasks,
  base,
  timeZone,
  now,
  month,
  hrefFor,
}: ViewProps & { month: string; hrefFor: (month: string) => string }) {
  const today = dateKey(now, timeZone);
  const byDay = new Map<string, TaskSummary[]>();
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const key = dateKey(task.dueDate, timeZone);
    byDay.set(key, [...(byDay.get(key) ?? []), task]);
  }
  const title = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}-01`));
  const dueDays = [...byDay.keys()].filter((key) => key.startsWith(month)).sort();

  const entry = (task: TaskSummary) => (
    <Link
      key={task.id}
      href={`${base}/${task.number}`}
      className={cn(
        "block truncate rounded-md bg-muted px-1.5 py-1 text-xs",
        task.status === "DONE" && "line-through",
        isOverdue(task, now) && "text-destructive",
      )}
    >
      {task.title}
    </Link>
  );

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="icon">
          <Link href={hrefFor(shiftMonth(month, -1))} aria-label="Previous month">
            <ChevronLeft aria-hidden />
          </Link>
        </Button>
        <h2 className="font-semibold">{title}</h2>
        <Button asChild variant="ghost" size="icon">
          <Link href={hrefFor(shiftMonth(month, 1))} aria-label="Next month">
            <ChevronRight aria-hidden />
          </Link>
        </Button>
      </div>

      <table className="hidden w-full table-fixed border-collapse text-left md:table">
        <caption className="sr-only">Tasks due in {title}</caption>
        <thead>
          <tr>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <th key={day} scope="col" className="p-1 text-xs font-medium text-muted-foreground">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(`${month}-01`).map((week, index) => (
            <tr key={index}>
              {week.map((day, column) => (
                <td key={day ?? `empty-${column}`} className="h-24 border p-1 align-top">
                  {day && (
                    <div className="space-y-1">
                      <span
                        aria-current={day === today ? "date" : undefined}
                        className={cn(
                          "inline-grid size-6 place-items-center rounded-md text-xs",
                          day === today && "bg-primary text-primary-foreground",
                        )}
                      >
                        {Number(day.slice(8))}
                      </span>
                      {byDay.get(day)?.map(entry)}
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Seven columns do not fit a phone, so it lists the days that have work. */}
      <ul className="space-y-3 md:hidden">
        {dueDays.length === 0 && (
          <li className="text-sm text-muted-foreground">Nothing is due this month.</li>
        )}
        {dueDays.map((day) => (
          <li key={day} className="space-y-1">
            <p className="text-xs font-medium">{formatDay(new Date(day), "UTC")}</p>
            {byDay.get(day)!.map(entry)}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function TimelineView({ tasks, base, timeZone }: ViewProps) {
  const rows = tasks
    .flatMap((task) => {
      const start = task.startDate ?? task.dueDate;
      const end = task.dueDate ?? task.startDate;
      if (!start || !end) return [];
      return [{ task, start: dateKey(start, timeZone), end: dateKey(end, timeZone) }];
    })
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

  if (rows.length === 0) {
    return <EmptyState icon={ListChecks}>Add start or due dates to see a timeline.</EmptyState>;
  }

  const first = rows[0]!.start;
  const last = rows.reduce((latest, row) => (row.end > latest ? row.end : latest), first);
  const span = daysBetween(first, last) + 1;
  const percent = (days: number) => `${(days / span) * 100}%`;
  const day = (key: string) => formatDay(new Date(key), "UTC");
  const undated = tasks.length - rows.length;

  return (
    <Card>
      <CardHeader title="Timeline" description={`${day(first)} to ${day(last)}`} />
      <ul className="space-y-3">
        {rows.map(({ task, start, end }) => (
          <li
            key={task.id}
            className="grid gap-1 sm:grid-cols-[14rem_1fr] sm:items-center sm:gap-3"
          >
            <div className="min-w-0">
              <Link href={`${base}/${task.number}`} className="block truncate rounded-sm text-sm">
                {task.title}
              </Link>
              <p className="text-xs text-muted-foreground">
                {start === end ? day(start) : `${day(start)} to ${day(end)}`} · {label(task.status)}
              </p>
            </div>
            <div aria-hidden className="relative h-3 rounded-full bg-muted">
              <span
                className={cn(
                  "absolute inset-y-0 min-w-2 rounded-full bg-chart",
                  task.status === "DONE" && "opacity-50",
                )}
                style={{
                  left: percent(daysBetween(first, start)),
                  width: percent(daysBetween(start, end) + 1),
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      {undated > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">
          {undated} task{undated === 1 ? " has" : "s have"} no dates.
        </p>
      )}
    </Card>
  );
}
