"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { signUpSchema } from "@/features/auth/schemas";
import { PASSWORD_MIN_LENGTH } from "@/lib/constants";

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const form = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(undefined);
    const result = await authClient.signUp.email({
      ...values,
      callbackURL: "/verify-email?verified=1",
    });
    if (result.error) {
      setError(authErrorMessage(result.error));
      return;
    }
    setLeaving(true);
    router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <FormField label="Full name" error={errors.name?.message}>
        {(control) => <Input {...control} {...form.register("name")} autoComplete="name" />}
      </FormField>
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input {...control} {...form.register("email")} type="email" autoComplete="email" />
        )}
      </FormField>
      <FormField
        label="Password"
        error={errors.password?.message}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
      >
        {(control) => (
          <PasswordInput {...control} {...form.register("password")} autoComplete="new-password" />
        )}
      </FormField>
      <Button type="submit" className="w-full" pending={isSubmitting || leaving}>
        Create account
      </Button>
    </form>
  );
}
