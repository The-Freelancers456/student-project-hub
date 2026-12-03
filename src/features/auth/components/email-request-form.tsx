"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { emailOnlySchema } from "@/features/auth/schemas";

const variants = {
  reset: {
    action: "Send reset link",
    done: "If an account exists for that email, a reset link is on its way.",
    request: (email: string) =>
      authClient.requestPasswordReset({ email, redirectTo: "/reset-password" }),
  },
  verification: {
    action: "Resend verification email",
    done: "If that account still needs verification, a new link is on its way.",
    request: (email: string) =>
      authClient.sendVerificationEmail({ email, callbackURL: "/verify-email?verified=1" }),
  },
} as const;

export function EmailRequestForm({
  variant,
  defaultEmail = "",
}: {
  variant: keyof typeof variants;
  defaultEmail?: string;
}) {
  const { action, done, request } = variants[variant];
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string }>();
  const form = useForm({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: defaultEmail },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ email }) => {
    setStatus(undefined);
    const result = await request(email);
    setStatus(
      result.error
        ? { tone: "error", message: authErrorMessage(result.error) }
        : { tone: "success", message: done },
    );
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      {status && <Alert tone={status.tone}>{status.message}</Alert>}
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input {...control} {...form.register("email")} type="email" autoComplete="email" />
        )}
      </FormField>
      <Button type="submit" className="w-full" pending={isSubmitting}>
        {action}
      </Button>
    </form>
  );
}
