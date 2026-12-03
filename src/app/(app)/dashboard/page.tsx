import { CircleCheck, CircleDashed } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { requireSession } from "@/features/auth/server/session";
import { findProfile } from "@/features/profile/server/profile-repository";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { user } = await requireSession();
  const profile = await findProfile(user.id);

  const checklist = [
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
      <PageHeader title={`Welcome, ${user.name}`} description="Get your account ready." />
      <Card>
        <CardHeader
          title="Account setup"
          description={`${checklist.filter((item) => item.done).length} of ${checklist.length} complete`}
        />
        <ul className="space-y-1">
          {checklist.map(({ label, done, href }) => {
            const Icon = done ? CircleCheck : CircleDashed;
            return (
              <li key={label}>
                <Link
                  href={href}
                  className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-muted"
                >
                  <Icon
                    className={done ? "size-5 text-success" : "size-5 text-muted-foreground"}
                    aria-hidden
                  />
                  <span>{label}</span>
                  <span className="sr-only">{done ? "(done)" : "(not done)"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
