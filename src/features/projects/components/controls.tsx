"use client";

import { useState } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { useAction } from "@/components/use-action";
import {
  acceptInvitationAction,
  changeRoleAction,
  changeStatusAction,
  declineInvitationAction,
  deleteProjectAction,
} from "@/features/projects/actions";
import { label, PROJECT_STATUSES, type ProjectStatus } from "@/features/projects/labels";
import type { ProjectRole } from "@/features/projects/policy";

export function StatusSelect({ projectId, status }: { projectId: string; status: ProjectStatus }) {
  const { pending, run } = useAction();
  return (
    <Select
      aria-label="Project status"
      className="w-auto"
      value={status}
      disabled={pending}
      onChange={(event) => run(() => changeStatusAction({ projectId, status: event.target.value }))}
    >
      {PROJECT_STATUSES.map((option) => (
        <option key={option} value={option}>
          {label(option)}
        </option>
      ))}
    </Select>
  );
}

export function RoleSelect(props: {
  projectId: string;
  userId: string;
  name: string;
  role: ProjectRole;
  options: ProjectRole[];
}) {
  const { pending, run } = useAction();
  return (
    <Select
      aria-label={`Role of ${props.name}`}
      className="w-auto"
      value={props.role}
      disabled={pending}
      onChange={(event) =>
        run(() =>
          changeRoleAction({
            projectId: props.projectId,
            userId: props.userId,
            role: event.target.value,
          }),
        )
      }
    >
      {props.options.map((option) => (
        <option key={option} value={option}>
          {label(option)}
        </option>
      ))}
    </Select>
  );
}

export function InvitationButtons({ id, project }: { id: string; project: string }) {
  const { pending, run } = useAction();
  return (
    <div className="flex gap-2">
      <Button
        type="button"
        size="sm"
        disabled={pending}
        aria-label={`Accept invitation to ${project}`}
        onClick={() => run(() => acceptInvitationAction(id))}
      >
        Accept
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        aria-label={`Decline invitation to ${project}`}
        onClick={() => run(() => declineInvitationAction(id))}
      >
        Decline
      </Button>
    </div>
  );
}

export function DeleteProjectForm({ projectId, title }: { projectId: string; title: string }) {
  const [confirmation, setConfirmation] = useState("");
  const { pending, run } = useAction();
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => deleteProjectAction(projectId, confirmation));
      }}
    >
      <FormField label="Type the project title to confirm" hint={title}>
        {(control) => (
          <Input
            {...control}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        )}
      </FormField>
      <Button
        type="submit"
        variant="destructive"
        pending={pending}
        disabled={confirmation.trim() !== title}
      >
        Delete project
      </Button>
    </form>
  );
}
