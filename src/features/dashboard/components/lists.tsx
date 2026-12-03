import { Bell, FileText, ListChecks, Users, Video } from "lucide-react";
import Link from "next/link";

import { UserAvatar } from "@/components/layout/user-avatar";
import { dueLabel, humanise } from "@/features/dashboard/metrics";
import type { DashboardData } from "@/features/dashboard/server/dashboard-repository";
import { safeRedirectPath } from "@/lib/redirect";
import { dateKey, formatDay, formatDayTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { EmptyState, Panel } from "./panel";

interface Zoned {
  timeZone: string;
}

export function MyTasks({
  tasks,
  now,
  timeZone,
  className,
}: Zoned & { tasks: DashboardData["tasks"]; now: Date; className?: string }) {
  const today = dateKey(now, timeZone);
  return (
    <Panel title="My tasks" description="Open tasks assigned to you" className={className}>
      {tasks.length === 0 ? (
        <EmptyState icon={ListChecks}>Nothing is assigned to you.</EmptyState>
      ) : (
        <ul className="divide-y">
          {tasks.map((task) => (
            <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  <Link
                    href={`/projects/${task.project.slug}/tasks/${task.number}`}
                    className="rounded-sm hover:underline"
                  >
                    {task.title}
                  </Link>
                </p>
                <p className="text-xs text-muted-foreground">
                  {task.project.title} · {humanise(task.status)}
                  {task.priority !== "NONE" && ` · ${humanise(task.priority)} priority`}
                </p>
              </div>
              {task.dueDate && (
                <span
                  className={cn(
                    "text-xs",
                    task.dueDate < now ? "font-medium text-destructive" : "text-muted-foreground",
                  )}
                >
                  {task.dueDate < now && dateKey(task.dueDate, timeZone) === today
                    ? "Overdue"
                    : dueLabel(dateKey(task.dueDate, timeZone), today)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

const isHttps = (url: string | null): url is string => Boolean(url?.startsWith("https://"));

export function Meetings({ meetings, timeZone }: Zoned & { meetings: DashboardData["meetings"] }) {
  return (
    <Panel title="Upcoming meetings">
      {meetings.length === 0 ? (
        <EmptyState icon={Video}>No meetings scheduled.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {meetings.map((meeting) => (
            <li key={meeting.id} className="text-sm">
              <p className="font-medium">{meeting.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatDayTime(meeting.startsAt, timeZone)}
                {meeting.location && ` · ${meeting.location}`}
              </p>
              {isHttps(meeting.meetingUrl) && (
                <a
                  href={meeting.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs underline"
                >
                  Join {meeting.title}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function Team({ project }: { project: DashboardData["project"] }) {
  return (
    <Panel title="Team">
      {!project ? (
        <EmptyState icon={Users}>Your team appears once you join a project.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {project.members.map(({ role, user }) => (
            <li key={user.id} className="flex items-center gap-3">
              <UserAvatar name={user.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{humanise(role)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function Notifications({
  items,
  unread,
  timeZone,
}: Zoned & { items: DashboardData["notifications"]; unread: number }) {
  return (
    <Panel title="Notifications" description={unread > 0 ? `${unread} unread` : undefined}>
      {items.length === 0 ? (
        <EmptyState icon={Bell}>You have no notifications.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex gap-2 text-sm">
              <span
                aria-hidden
                className={cn("mt-1.5 size-2 shrink-0 rounded-full", !item.readAt && "bg-chart")}
              />
              <div>
                {/* Only links into this app are followed. */}
                {item.href && safeRedirectPath(item.href) === item.href ? (
                  <Link href={item.href} className="rounded-sm hover:underline">
                    {item.title}
                  </Link>
                ) : (
                  <p>{item.title}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDay(item.createdAt, timeZone)}
                  {!item.readAt && <span className="sr-only"> (unread)</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function RecentFiles({ files, timeZone }: Zoned & { files: DashboardData["files"] }) {
  return (
    <Panel title="Recent files">
      {files.length === 0 ? (
        <EmptyState icon={FileText}>No files yet.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3">
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {file.project.title} · {formatDay(file.updatedAt, timeZone)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
