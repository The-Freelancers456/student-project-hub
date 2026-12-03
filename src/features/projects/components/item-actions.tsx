"use client";

import { ConfirmButton } from "@/components/confirm-button";
import {
  deleteMilestoneAction,
  deleteNoteAction,
  removeMemberAction,
  revokeInvitationAction,
} from "@/features/projects/actions";

interface Item {
  projectId: string;
  itemId: string;
  name: string;
}

export function DeleteMilestone({ name, ...ids }: Item) {
  return (
    <ConfirmButton
      label="Delete"
      accessibleLabel={`Delete milestone ${name}`}
      title="Delete this milestone?"
      description={`"${name}" will be removed from the timeline.`}
      action={() => deleteMilestoneAction(ids)}
    />
  );
}

export function DeleteNote({ name, ...ids }: Item) {
  return (
    <ConfirmButton
      label="Delete"
      accessibleLabel={`Delete note ${name}`}
      title="Delete this note?"
      description={`"${name}" will no longer be visible to the team.`}
      action={() => deleteNoteAction(ids)}
    />
  );
}

export function RevokeInvitation({ name, ...ids }: Item) {
  return (
    <ConfirmButton
      label="Revoke"
      accessibleLabel={`Revoke invitation for ${name}`}
      title="Revoke this invitation?"
      description={`The link sent to ${name} will stop working.`}
      action={() => revokeInvitationAction(ids)}
    />
  );
}

export function RemoveMember(props: {
  projectId: string;
  userId: string;
  name: string;
  self: boolean;
}) {
  const { projectId, userId, name, self } = props;
  return (
    <ConfirmButton
      label={self ? "Leave" : "Remove"}
      accessibleLabel={self ? "Leave project" : `Remove ${name}`}
      title={self ? "Leave this project?" : `Remove ${name}?`}
      description={
        self
          ? "You will lose access until someone invites you again."
          : "They will lose access to the project immediately."
      }
      action={() => removeMemberAction({ projectId, userId })}
    />
  );
}
