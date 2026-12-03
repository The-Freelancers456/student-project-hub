"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { inviteAction, saveMilestoneAction, saveNoteAction } from "@/features/projects/actions";
import { label, MILESTONE_STATUSES, roleDescriptions } from "@/features/projects/labels";
import type { ProjectRole } from "@/features/projects/policy";
import {
  inviteSchema,
  milestoneSchema,
  noteSchema,
  type InviteInput,
  type MilestoneInput,
  type NoteInput,
} from "@/features/projects/schemas";
import { useSubmit } from "./use-submit";

export function MilestoneForm({
  projectId,
  milestoneId = null,
  defaultValues = { title: "", description: "", dueDate: "", status: "PENDING" },
}: {
  projectId: string;
  milestoneId?: string | null;
  defaultValues?: MilestoneInput;
}) {
  const form = useForm({ resolver: zodResolver(milestoneSchema), defaultValues });
  const { errors, isSubmitting } = form.formState;
  const { submit, error } = useSubmit(
    (values: MilestoneInput) => saveMilestoneAction(projectId, milestoneId, values),
    () => !milestoneId && form.reset(),
  );

  return (
    <form
      onSubmit={form.handleSubmit(() => submit(form.getValues()))}
      method="post"
      noValidate
      className="grid gap-4 sm:grid-cols-2"
    >
      {error && (
        <div className="sm:col-span-2">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <div className="sm:col-span-2">
        <FormField label="Milestone title" error={errors.title?.message}>
          {(control) => <Input {...control} {...form.register("title")} />}
        </FormField>
      </div>
      <FormField label="Due date" error={errors.dueDate?.message}>
        {(control) => <Input {...control} type="date" {...form.register("dueDate")} />}
      </FormField>
      <FormField label="Milestone status" error={errors.status?.message}>
        {(control) => (
          <Select {...control} {...form.register("status")}>
            {MILESTONE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <div className="sm:col-span-2">
        <FormField label="Description" error={errors.description?.message}>
          {(control) => <Textarea {...control} rows={2} {...form.register("description")} />}
        </FormField>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" pending={isSubmitting}>
          {milestoneId ? "Save milestone" : "Add milestone"}
        </Button>
      </div>
    </form>
  );
}

export function NoteForm({
  projectId,
  noteId = null,
  defaultValues = { title: "", body: "" },
}: {
  projectId: string;
  noteId?: string | null;
  defaultValues?: NoteInput;
}) {
  const form = useForm({ resolver: zodResolver(noteSchema), defaultValues });
  const { errors, isSubmitting } = form.formState;
  const { submit, error } = useSubmit(
    (values: NoteInput) => saveNoteAction(projectId, noteId, values),
    () => !noteId && form.reset(),
  );

  return (
    <form
      onSubmit={form.handleSubmit(() => submit(form.getValues()))}
      method="post"
      noValidate
      className="space-y-4"
    >
      {error && <Alert tone="error">{error}</Alert>}
      <FormField label="Note title" error={errors.title?.message}>
        {(control) => <Input {...control} {...form.register("title")} />}
      </FormField>
      <FormField label="Note" error={errors.body?.message}>
        {(control) => <Textarea {...control} rows={5} {...form.register("body")} />}
      </FormField>
      <Button type="submit" pending={isSubmitting}>
        {noteId ? "Save note" : "Add note"}
      </Button>
    </form>
  );
}

export function InviteForm({ projectId, roles }: { projectId: string; roles: ProjectRole[] }) {
  const form = useForm({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: roles[0]! },
  });
  const { errors, isSubmitting } = form.formState;
  const role = useWatch({ control: form.control, name: "role" });
  const { submit, error } = useSubmit(
    (values: InviteInput) => inviteAction(projectId, values),
    () => form.reset(),
  );

  return (
    <form
      onSubmit={form.handleSubmit(() => submit(form.getValues()))}
      method="post"
      noValidate
      className="grid items-start gap-4 sm:grid-cols-2"
    >
      {error && (
        <div className="sm:col-span-2">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <FormField label="Email address" error={errors.email?.message}>
        {(control) => <Input {...control} type="email" {...form.register("email")} />}
      </FormField>
      <FormField label="Invite as" hint={roleDescriptions[role]} error={errors.role?.message}>
        {(control) => (
          <Select {...control} {...form.register("role")}>
            {roles.map((option) => (
              <option key={option} value={option}>
                {label(option)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" pending={isSubmitting}>
          Send invitation
        </Button>
      </div>
    </form>
  );
}
