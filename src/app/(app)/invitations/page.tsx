import { MailOpen } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { requireSession } from "@/features/auth/server/session";
import { EmptyState } from "@/features/dashboard/components/panel";
import { InvitationList } from "@/features/projects/components/invitation-list";
import { invitationsFor } from "@/features/projects/server/member-service";

export const metadata: Metadata = { title: "Invitations" };

export default async function InvitationsPage() {
  const { user } = await requireSession();
  const invitations = await invitationsFor(user);

  return (
    <>
      <PageHeader title="Invitations" description={`Sent to ${user.email}.`} />
      {invitations.length === 0 ? (
        <EmptyState icon={MailOpen}>You have no pending invitations.</EmptyState>
      ) : (
        <InvitationList invitations={invitations} />
      )}
    </>
  );
}
