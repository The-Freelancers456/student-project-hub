"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { resetPasswordSchema } from "@/features/auth/schemas";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ password }) => {
    setError(undefined);
    const result = await authClient.resetPassword({ newPassword: password, token });
    if (result.error) {
      setError(authErrorMessage(result.error));
      return;
    }
    setLeaving(true);
    router.replace("/sign-in?reset=1");
    router.refresh();
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <FormField label="New password" error={errors.password?.message}>
        {(control) => (
          <PasswordInput {...control} {...form.register("password")} autoComplete="new-password" />
        )}
      </FormField>
      <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
        {(control) => (
          <PasswordInput
            {...control}
            {...form.register("confirmPassword")}
            autoComplete="new-password"
          />
        )}
      </FormField>
      <Button type="submit" className="w-full" pending={isSubmitting || leaving}>
        Set new password
      </Button>
    </form>
  );
}
