"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/confirm-button";
import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useAction } from "@/components/use-action";
import { useSubmit } from "@/features/projects/components/use-submit";
import {
  addChecklistItemAction,
  addCommentAction,
  deleteTaskAction,
  removeChecklistItemAction,
  removeCommentAction,
  toggleChecklistItemAction,
} from "@/features/tasks/actions";
import { checklistSchema, commentSchema } from "@/features/tasks/schemas";
import type { ActionResult } from "@/lib/action-result";

interface Ids {
  projectId: string;
  taskId: string;
}

function ChecklistBox({
  item,
  disabled,
  onToggle,
}: {
  item: { content: string; isDone: boolean };
  disabled: boolean;
  onToggle: (done: boolean) => Promise<ActionResult>;
}) {
  // Ticks at once; reverts by itself if the server refuses.
  const [done, setDone] = useOptimistic(item.isDone);
  const [saving, startTransition] = useTransition();

  const change = (next: boolean) =>
    startTransition(async () => {
      setDone(next);
      try {
        const result = await onToggle(next);
        if (result.ok) toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("Could not reach the server. Check your connection.");
      }
    });

  return (
    <label aria-busy={saving} className="flex min-w-0 flex-1 items-center gap-3 py-1 text-sm">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={done}
        disabled={disabled}
        onChange={(event) => change(event.target.checked)}
      />
      <span className={done ? "break-words line-through" : "break-words"}>{item.content}</span>
    </label>
  );
}

export function Checklist({
  projectId,
  taskId,
  items,
  editable,
}: Ids & { items: Array<{ id: string; content: string; isDone: boolean }>; editable: boolean }) {
  const { pending, run } = useAction();
  const form = useForm({ resolver: zodResolver(checklistSchema), defaultValues: { content: "" } });
  const { submit, error } = useSubmit(
    (values: { content: string }) => addChecklistItemAction(projectId, taskId, values),
    () => form.reset(),
  );
  const ids = { projectId, taskId };

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground">No checklist items.</p>}
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            <ChecklistBox
              item={item}
              disabled={!editable}
              onToggle={(done) => toggleChecklistItemAction({ ...ids, itemId: item.id, done })}
            />
            {editable && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={pending}
                aria-label={`Remove checklist item ${item.content}`}
                onClick={() => run(() => removeChecklistItemAction({ ...ids, itemId: item.id }))}
              >
                <X aria-hidden />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {editable && (
        <form
          onSubmit={form.handleSubmit(() => submit(form.getValues()))}
          method="post"
          noValidate
          className="space-y-3"
        >
          {error && <Alert tone="error">{error}</Alert>}
          <FormField label="New checklist item" error={form.formState.errors.content?.message}>
            {(control) => <Input {...control} {...form.register("content")} />}
          </FormField>
          <Button type="submit" variant="outline" size="sm" pending={form.formState.isSubmitting}>
            Add item
          </Button>
        </form>
      )}
    </div>
  );
}

export function CommentForm({ projectId, taskId, names }: Ids & { names: string[] }) {
  const form = useForm({ resolver: zodResolver(commentSchema), defaultValues: { body: "" } });
  const { submit, error } = useSubmit(
    (values: { body: string }) => addCommentAction(projectId, taskId, values),
    () => form.reset(),
  );

  const mention = (name: string) => {
    const body = form.getValues("body");
    form.setValue("body", `${body}${body && !/\s$/.test(body) ? " " : ""}@${name} `);
    form.setFocus("body");
  };

  return (
    <form
      onSubmit={form.handleSubmit(() => submit(form.getValues()))}
      method="post"
      noValidate
      className="space-y-3"
    >
      {error && <Alert tone="error">{error}</Alert>}
      <FormField
        label="Comment"
        hint="Type @ and a member's full name to notify them."
        error={form.formState.errors.body?.message}
      >
        {(control) => <Textarea {...control} rows={3} {...form.register("body")} />}
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={form.formState.isSubmitting}>
          Post comment
        </Button>
        {names.length > 0 && (
          <Select
            aria-label="Mention a member"
            className="w-auto"
            value=""
            onChange={(event) => mention(event.target.value)}
          >
            <option value="">Mention…</option>
            {names.map((name, index) => (
              <option key={`${name}-${index}`} value={name}>
                {name}
              </option>
            ))}
          </Select>
        )}
      </div>
    </form>
  );
}

export function DeleteComment({ author, ...ids }: Ids & { itemId: string; author: string }) {
  return (
    <ConfirmButton
      label="Delete"
      accessibleLabel={`Delete comment by ${author}`}
      title="Delete this comment?"
      description="It will no longer be visible to the team."
      action={() => removeCommentAction(ids)}
    />
  );
}

export function DeleteTask({ title, listHref, ...ids }: Ids & { title: string; listHref: string }) {
  return (
    <ConfirmButton
      label="Delete task"
      title="Delete this task?"
      description={`"${title}" will be removed from every view.`}
      action={() => deleteTaskAction(ids, listHref)}
    />
  );
}
