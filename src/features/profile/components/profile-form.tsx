"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { updateProfileAction } from "@/features/profile/actions";
import { profileSchema, type ProfileInput } from "@/features/profile/schemas";

const fields: Array<{ name: keyof ProfileInput; label: string; hint?: string; wide?: boolean }> = [
  { name: "name", label: "Full name", wide: true },
  { name: "rollNumber", label: "Roll number" },
  { name: "phone", label: "Phone" },
  { name: "batchYear", label: "Batch year" },
  { name: "semester", label: "Semester" },
  { name: "githubUrl", label: "GitHub profile" },
  { name: "linkedinUrl", label: "LinkedIn profile" },
  { name: "skills", label: "Skills", hint: "Separate skills with commas.", wide: true },
  { name: "bio", label: "About you", wide: true },
];

export function ProfileForm({ defaultValues }: { defaultValues: ProfileInput }) {
  const router = useRouter();
  const form = useForm({ resolver: zodResolver(profileSchema), defaultValues });
  const { errors, isSubmitting, isDirty } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      const result = await updateProfileAction(values);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      form.reset(values);
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Check your connection.");
    }
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ name, label, hint, wide }) => (
        <div key={name} className={wide ? "sm:col-span-2" : undefined}>
          <FormField label={label} hint={hint} error={errors[name]?.message}>
            {(control) =>
              name === "bio" ? (
                <Textarea {...control} {...form.register(name)} />
              ) : (
                <Input {...control} {...form.register(name)} />
              )
            }
          </FormField>
        </div>
      ))}
      <div className="sm:col-span-2">
        <Button type="submit" pending={isSubmitting} disabled={!isDirty}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
