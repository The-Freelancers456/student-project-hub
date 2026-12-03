"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { label } from "@/features/projects/labels";
import { useSubmit } from "@/features/projects/components/use-submit";
import { createTaskAction, updateTaskAction } from "@/features/tasks/actions";
import { PRIORITIES, RECURRENCES, TASK_STATUSES } from "@/features/tasks/constants";
import { taskSchema, type TaskInput } from "@/features/tasks/schemas";

const blank: TaskInput = {
  title: "",
  description: "",
  status: "TODO",
  priority: "NONE",
  startDate: "",
  dueDate: "",
  recurrence: "NONE",
  milestoneId: "",
  assigneeIds: [],
};

export interface Option {
  id: string;
  name: string;
}

interface TaskFormProps {
  projectId: string;
  members: Option[];
  milestones: Option[];
  task?: { id: string; version: number; values: TaskInput };
}

const choices = [
  { name: "status", label: "Status", values: TASK_STATUSES },
  { name: "priority", label: "Priority", values: PRIORITIES },
] as const;

export function TaskForm({ projectId, members, milestones, task }: TaskFormProps) {
  const form = useForm({ resolver: zodResolver(taskSchema), defaultValues: task?.values ?? blank });
  const { errors, isSubmitting } = form.formState;
  const { submit, error } = useSubmit(
    (values: TaskInput) =>
      task
        ? updateTaskAction(projectId, task.id, task.version, values)
        : createTaskAction(projectId, values),
    () => !task && form.reset(),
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
        <FormField label="Task title" error={errors.title?.message}>
          {(control) => <Input {...control} {...form.register("title")} />}
        </FormField>
      </div>
      <div className="sm:col-span-2">
        <FormField label="Description" error={errors.description?.message}>
          {(control) => <Textarea {...control} rows={3} {...form.register("description")} />}
        </FormField>
      </div>
      {choices.map((choice) => (
        <FormField key={choice.name} label={choice.label} error={errors[choice.name]?.message}>
          {(control) => (
            <Select {...control} {...form.register(choice.name)}>
              {choice.values.map((value) => (
                <option key={value} value={value}>
                  {label(value)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      ))}
      <FormField label="Start date" error={errors.startDate?.message}>
        {(control) => <Input {...control} type="date" {...form.register("startDate")} />}
      </FormField>
      <FormField label="Due date" error={errors.dueDate?.message}>
        {(control) => <Input {...control} type="date" {...form.register("dueDate")} />}
      </FormField>
      <FormField
        label="Repeats"
        hint="The next one is created when this one is done."
        error={errors.recurrence?.message}
      >
        {(control) => (
          <Select {...control} {...form.register("recurrence")}>
            {RECURRENCES.map((value) => (
              <option key={value} value={value}>
                {value === "NONE" ? "Does not repeat" : label(value)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label="Milestone" error={errors.milestoneId?.message}>
        {(control) => (
          <Select {...control} {...form.register("milestoneId")}>
            <option value="">None</option>
            {milestones.map((milestone) => (
              <option key={milestone.id} value={milestone.id}>
                {milestone.name}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">Assignees</legend>
        <div className="flex flex-wrap gap-2">
          {members.map((member) => (
            <label
              key={member.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                value={member.id}
                className="accent-primary"
                {...form.register("assigneeIds")}
              />
              {member.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <Button type="submit" pending={isSubmitting}>
          {task ? "Save task" : "Create task"}
        </Button>
      </div>
    </form>
  );
}
