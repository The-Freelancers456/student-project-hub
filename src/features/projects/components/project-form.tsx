"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { createProjectAction, updateProjectAction } from "@/features/projects/actions";
import { projectSchema, type ProjectInput } from "@/features/projects/schemas";
import { useSubmit } from "./use-submit";

const blank: ProjectInput = {
  title: "",
  summary: "",
  problem: "",
  startDate: "",
  dueDate: "",
  repositoryUrl: "",
  technologies: "",
};

export function ProjectForm({
  projectId,
  defaultValues = blank,
}: {
  projectId?: string;
  defaultValues?: ProjectInput;
}) {
  const form = useForm({ resolver: zodResolver(projectSchema), defaultValues });
  const { errors, isSubmitting } = form.formState;
  const { submit, error } = useSubmit((values: ProjectInput) =>
    projectId ? updateProjectAction(projectId, values) : createProjectAction(values),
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
        <FormField label="Project title" error={errors.title?.message}>
          {(control) => <Input {...control} {...form.register("title")} />}
        </FormField>
      </div>
      <div className="sm:col-span-2">
        <FormField label="Summary" error={errors.summary?.message}>
          {(control) => <Textarea {...control} rows={2} {...form.register("summary")} />}
        </FormField>
      </div>
      <div className="sm:col-span-2">
        <FormField label="Problem statement" error={errors.problem?.message}>
          {(control) => <Textarea {...control} rows={4} {...form.register("problem")} />}
        </FormField>
      </div>
      <FormField label="Start date" error={errors.startDate?.message}>
        {(control) => <Input {...control} type="date" {...form.register("startDate")} />}
      </FormField>
      <FormField label="Submission date" error={errors.dueDate?.message}>
        {(control) => <Input {...control} type="date" {...form.register("dueDate")} />}
      </FormField>
      <FormField label="Repository link" error={errors.repositoryUrl?.message}>
        {(control) => <Input {...control} type="url" {...form.register("repositoryUrl")} />}
      </FormField>
      <FormField
        label="Technology stack"
        hint="Separate names with commas."
        error={errors.technologies?.message}
      >
        {(control) => <Input {...control} {...form.register("technologies")} />}
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" pending={isSubmitting}>
          {projectId ? "Save project" : "Create project"}
        </Button>
      </div>
    </form>
  );
}
