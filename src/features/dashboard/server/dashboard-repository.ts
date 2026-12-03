import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { DAY_MS } from "@/lib/time";
import { db } from "@/server/db";

const OPEN: Prisma.EnumTaskStatusFilter = { notIn: ["DONE", "CANCELLED"] };

/**
 * Everything the dashboard shows. Each query is scoped to the user: project data
 * is reachable only through current membership.
 */
export async function loadDashboard(userId: string, now = new Date()) {
  const visible = { deletedAt: null, members: { some: { userId } } };
  const mine = { deletedAt: null, assignees: { some: { userId } }, project: visible };
  // Wide enough to cover the current month in any time zone, and upcoming days.
  const calendar = {
    gte: new Date(now.getTime() - 32 * DAY_MS),
    lte: new Date(now.getTime() + 32 * DAY_MS),
  };

  const [project, projectCount, tasks, openCount, overdueCount, completedThisWeek] =
    await Promise.all([
      db.project.findFirst({
        where: { ...visible, status: { not: "ARCHIVED" } },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          slug: true,
          title: true,
          summary: true,
          status: true,
          dueDate: true,
          technologies: { select: { technology: { select: { name: true } } } },
          milestones: {
            where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
            orderBy: { dueDate: { sort: "asc", nulls: "last" } },
            take: 1,
            select: { title: true, dueDate: true },
          },
          members: {
            orderBy: { joinedAt: "asc" },
            select: { role: true, user: { select: { id: true, name: true } } },
          },
        },
      }),
      db.project.count({ where: visible }),
      db.task.findMany({
        where: { ...mine, status: OPEN },
        orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
        take: 6,
        select: {
          id: true,
          title: true,
          status: true,
          number: true,
          priority: true,
          dueDate: true,
          project: { select: { title: true, slug: true } },
        },
      }),
      db.task.count({ where: { ...mine, status: OPEN } }),
      db.task.count({ where: { ...mine, status: OPEN, dueDate: { lt: now } } }),
      db.task.count({
        where: {
          ...mine,
          status: "DONE",
          completedAt: { gte: new Date(now.getTime() - 7 * DAY_MS) },
        },
      }),
    ]);

  const [meetings, calendarEvents, calendarTasks, notifications, unreadCount, files] =
    await Promise.all([
      db.event.findMany({
        where: { project: visible, type: { in: ["MEETING", "REVIEW"] }, endsAt: { gte: now } },
        orderBy: { startsAt: "asc" },
        take: 4,
        select: { id: true, title: true, startsAt: true, location: true, meetingUrl: true },
      }),
      db.event.findMany({
        where: { project: visible, startsAt: calendar },
        select: { startsAt: true },
      }),
      db.task.findMany({
        where: { ...mine, status: OPEN, dueDate: calendar },
        select: { dueDate: true },
      }),
      db.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, title: true, href: true, readAt: true, createdAt: true },
      }),
      db.notification.count({ where: { userId, readAt: null } }),
      db.fileAsset.findMany({
        where: { deletedAt: null, project: visible },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, name: true, updatedAt: true, project: { select: { title: true } } },
      }),
    ]);

  const [statusGroups, completions] = project
    ? await Promise.all([
        db.task.groupBy({
          by: ["status"],
          where: { projectId: project.id, deletedAt: null },
          _count: { _all: true },
        }),
        db.task.findMany({
          where: {
            projectId: project.id,
            deletedAt: null,
            status: "DONE",
            completedAt: { gte: new Date(now.getTime() - 57 * DAY_MS) },
          },
          select: { completedAt: true },
        }),
      ])
    : [[], []];

  return {
    project,
    stats: { projects: projectCount, open: openCount, overdue: overdueCount, completedThisWeek },
    tasks,
    statusCounts: statusGroups.map((group) => ({ status: group.status, count: group._count._all })),
    completedDates: completions.flatMap((task) => (task.completedAt ? [task.completedAt] : [])),
    meetings,
    eventDates: calendarEvents.map((event) => event.startsAt),
    taskDueDates: calendarTasks.flatMap((task) => (task.dueDate ? [task.dueDate] : [])),
    notifications,
    unreadCount,
    files,
  };
}

export type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;
