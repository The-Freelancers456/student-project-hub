import { ChartColumn } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";

import { PageHeader } from "@/components/layout/page-header";
import { requireSession } from "@/features/auth/server/session";
import { AccountSetup, QuickActions } from "@/features/dashboard/components/account-panels";
import { StatusChart, TrendChart } from "@/features/dashboard/components/charts";
import {
  Meetings,
  MyTasks,
  Notifications,
  RecentFiles,
  Team,
} from "@/features/dashboard/components/lists";
import { MonthCalendar } from "@/features/dashboard/components/month-calendar";
import { CurrentProject, StatTiles } from "@/features/dashboard/components/overview";
import { EmptyState, Panel } from "@/features/dashboard/components/panel";
import { progress, statusBreakdown, weeklyCompletions } from "@/features/dashboard/metrics";
import { loadDashboard } from "@/features/dashboard/server/dashboard-repository";
import { findProfile } from "@/features/profile/server/profile-repository";
import { dateKey, resolveTimeZone, TIME_ZONE_COOKIE } from "@/lib/time";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { user } = await requireSession();
  const now = new Date();
  const [profile, data, cookieStore] = await Promise.all([
    findProfile(user.id),
    loadDashboard(user.id, now),
    cookies(),
  ]);
  const timeZone = resolveTimeZone(cookieStore.get(TIME_ZONE_COOKIE)?.value);
  const today = dateKey(now, timeZone);
  const hasTasks = progress(data.statusCounts).total > 0;

  const setup = [
    { label: "Verify your email", done: user.emailVerified, href: "/settings/security" },
    {
      label: "Complete your student profile",
      done: Boolean(profile?.rollNumber && profile.batchYear),
      href: "/settings/profile",
    },
    {
      label: "Turn on two-factor authentication",
      done: Boolean(user.twoFactorEnabled),
      href: "/settings/security",
    },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome, ${user.name}`}
        description="Here is where your project stands."
      />
      <AccountSetup steps={setup} />
      <StatTiles stats={data.stats} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <CurrentProject data={data} today={today} className="lg:col-span-2" />
        <QuickActions />

        <MyTasks tasks={data.tasks} now={now} timeZone={timeZone} className="lg:col-span-2" />
        <MonthCalendar
          today={today}
          timeZone={timeZone}
          eventDates={data.eventDates}
          taskDueDates={data.taskDueDates}
        />

        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-3">
          <Panel title="Tasks by status" description="Current project">
            {hasTasks ? (
              <StatusChart data={statusBreakdown(data.statusCounts)} />
            ) : (
              <EmptyState icon={ChartColumn}>
                The chart appears once the project has tasks.
              </EmptyState>
            )}
          </Panel>
          <Panel title="Completed per week" description="Current project, last 8 weeks">
            {data.completedDates.length > 0 ? (
              <TrendChart data={weeklyCompletions(data.completedDates, now, timeZone)} />
            ) : (
              <EmptyState icon={ChartColumn}>No tasks completed in this period.</EmptyState>
            )}
          </Panel>
        </div>

        <Meetings meetings={data.meetings} timeZone={timeZone} />
        <Team project={data.project} />
        <Notifications items={data.notifications} unread={data.unreadCount} timeZone={timeZone} />
        <div className="lg:col-span-3">
          <RecentFiles files={data.files} timeZone={timeZone} />
        </div>
      </div>
    </>
  );
}
