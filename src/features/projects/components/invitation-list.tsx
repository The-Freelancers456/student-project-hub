import { label } from "@/features/projects/labels";
import { InvitationButtons } from "./controls";

interface Invitation {
  id: string;
  role: string;
  project: { title: string };
  invitedBy: { name: string };
}

export function InvitationList({ invitations }: { invitations: Invitation[] }) {
  return (
    <ul className="space-y-3">
      {invitations.map((invitation) => (
        <li
          key={invitation.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl glass p-4"
        >
          <div>
            <p className="font-medium">{invitation.project.title}</p>
            <p className="text-sm text-muted-foreground">
              {invitation.invitedBy.name} invited you as {label(invitation.role)}
            </p>
          </div>
          <InvitationButtons id={invitation.id} project={invitation.project.title} />
        </li>
      ))}
    </ul>
  );
}
