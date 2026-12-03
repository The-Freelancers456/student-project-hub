import type { Metadata } from "next";
import { cookies } from "next/headers";

import { Card, CardHeader } from "@/components/ui/card";
import { describeActivity } from "@/features/projects/labels";
import { listActivity } from "@/features/projects/server/project-repository";
import { requireProject } from "@/features/projects/server/viewer";
import { formatDayTime, resolveTimeZone, TIME_ZONE_COOKIE } from "@/lib/time";

export const metadata: Metadata = { title: "History" };

export default async function HistoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { project } = await requireProject((await params).slug);
  const [activity, cookieStore] = await Promise.all([listActivity(project.id), cookies()]);
  const timeZone = resolveTimeZone(cookieStore.get(TIME_ZONE_COOKIE)?.value);

  return (
    <Card>
      <CardHeader title="Project history" description="The latest 100 changes." />
      <ol className="divide-y">
        {activity.map((entry) => (
          <li key={entry.id} className="py-3 text-sm">
            <p className="break-words">
              <span className="font-medium">{entry.actor?.name ?? "Former user"}</span>{" "}
              {describeActivity(entry.action, entry.changes)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDayTime(entry.createdAt, timeZone)}
            </p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
