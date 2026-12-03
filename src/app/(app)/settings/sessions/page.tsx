import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { requireSession } from "@/features/auth/server/session";
import {
  RevokeOtherSessionsButton,
  RevokeSessionButton,
} from "@/features/security/components/session-actions";
import { listActiveSessions } from "@/features/security/server/security-repository";
import { describeUserAgent } from "@/lib/user-agent";

export const metadata: Metadata = { title: "Sessions" };

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function SessionsPage() {
  const { user, session: current } = await requireSession();
  const sessions = await listActiveSessions(user.id);

  return (
    <>
      <PageHeader title="Sessions" description="Devices that are signed in to your account." />
      <Card>
        <CardHeader title="Active sessions" description="Times are shown in UTC." />
        <ul className="divide-y">
          {sessions.map((session) => {
            const device = describeUserAgent(session.userAgent);
            const lastActive = dateFormat.format(session.updatedAt);
            return (
              <li key={session.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{device}</p>
                  <p className="text-xs text-muted-foreground">
                    {session.ipAddress || "IP unknown"} · last active {lastActive}
                  </p>
                </div>
                {session.id === current.id ? (
                  <span className="text-xs font-medium text-success">This device</span>
                ) : (
                  <RevokeSessionButton sessionId={session.id} label={`${device}, ${lastActive}`} />
                )}
              </li>
            );
          })}
        </ul>
        {sessions.length > 1 && (
          <div className="mt-4">
            <RevokeOtherSessionsButton />
          </div>
        )}
      </Card>
    </>
  );
}
