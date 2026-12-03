import type { Metadata } from "next";

import { UserAvatar } from "@/components/layout/user-avatar";
import { Card, CardHeader } from "@/components/ui/card";
import { RoleSelect } from "@/features/projects/components/controls";
import { RemoveMember, RevokeInvitation } from "@/features/projects/components/item-actions";
import { InviteForm } from "@/features/projects/components/item-forms";
import { label } from "@/features/projects/labels";
import { assignableRoles, can, canRemove, invitableRoles } from "@/features/projects/policy";
import { listProjectInvitations } from "@/features/projects/server/member-repository";
import { requireProject } from "@/features/projects/server/viewer";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({ params }: { params: Promise<{ slug: string }> }) {
  const { user, project, role } = await requireProject((await params).slug);
  const manage = can(role, "member.manage");
  // Invitee addresses are shown only to people who can manage members.
  const invitations = manage ? await listProjectInvitations(project.id) : [];

  return (
    <>
      <Card>
        <CardHeader title="Team" />
        <ul className="divide-y">
          {project.members.map((member) => {
            const self = member.userId === user.id;
            const options = assignableRoles(role, member.role);
            return (
              <li key={member.userId} className="flex flex-wrap items-center gap-3 py-3">
                <UserAvatar name={member.user.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.user.name}
                    {self && " (you)"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {label(member.role)} · joined {formatDate(member.joinedAt)}
                  </p>
                </div>
                {options.length > 1 && (
                  <RoleSelect
                    projectId={project.id}
                    userId={member.userId}
                    name={member.user.name}
                    role={member.role}
                    options={options}
                  />
                )}
                {(self || canRemove(role, member.role)) && (
                  <RemoveMember
                    projectId={project.id}
                    userId={member.userId}
                    name={member.user.name}
                    self={self}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {manage && (
        <Card>
          <CardHeader
            title="Invite someone"
            description="They join after accepting with an account that uses this email address."
          />
          <InviteForm projectId={project.id} roles={invitableRoles(role)} />
        </Card>
      )}

      {invitations.length > 0 && (
        <Card>
          <CardHeader title="Pending invitations" />
          <ul className="divide-y">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{invitation.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {label(invitation.role)} · expires {formatDate(invitation.expiresAt)}
                  </p>
                </div>
                <RevokeInvitation
                  projectId={project.id}
                  itemId={invitation.id}
                  name={invitation.email}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
