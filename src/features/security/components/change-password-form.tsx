"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { changePasswordSchema } from "@/features/auth/schemas";

const fields = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "password", label: "New password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
] as const;

export function ChangePasswordForm() {
  const [error, setError] = useState<string>();
  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(undefined);
    const result = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.password,
      revokeOtherSessions: true,
    });
    if (result.error) {
      setError(authErrorMessage(result.error));
      return;
    }
    form.reset();
    toast.success("Password changed. Other sessions were signed out.");
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="max-w-sm space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {fields.map(({ name, label, autoComplete }) => (
        <FormField key={name} label={label} error={errors[name]?.message}>
          {(control) => (
            <PasswordInput {...control} {...form.register(name)} autoComplete={autoComplete} />
          )}
        </FormField>
      ))}
      <Button type="submit" pending={isSubmitting}>
        Change password
      </Button>
    </form>
  );
}
