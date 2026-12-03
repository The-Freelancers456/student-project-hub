import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/features/auth/server/session";
import { InvitationList } from "@/features/projects/components/invitation-list";
import { invitationTokenSchema } from "@/features/projects/schemas";
import { invitationByToken } from "@/features/projects/server/member-service";

export const metadata: Metadata = { title: "Invitation" };

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { user } = await requireSession();
  const token = invitationTokenSchema.safeParse((await params).token);
  const result = token.success
    ? await invitationByToken(user, token.data)
    : { state: "invalid" as const };

  return (
    <>
      <PageHeader title="Project invitation" description={`Signed in as ${user.email}.`} />
      {result.state === "ready" ? (
        <InvitationList invitations={[result.invitation]} />
      ) : (
        <>
          <Alert tone="error">
            {result.state === "invalid"
              ? "This invitation is invalid, expired or already used."
              : "This invitation was sent to a different email address. Sign out and use that account."}
          </Alert>
          <Button asChild variant="outline">
            <Link href="/invitations">View my invitations</Link>
          </Button>
        </>
      )}
    </>
  );
}
