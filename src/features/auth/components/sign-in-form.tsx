"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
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
import { signInSchema } from "@/features/auth/schemas";

export function SignInForm({ next, initialError }: { next: string; initialError?: string }) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [leaving, setLeaving] = useState(false);
  const form = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(undefined);
    const result = await authClient.signIn.email({ ...values, callbackURL: next });
    if (result.error) {
      setError(authErrorMessage(result.error));
      return;
    }
    setLeaving(true);
    if ("twoFactorRedirect" in result.data && result.data.twoFactorRedirect) {
      router.push(`/two-factor?next=${encodeURIComponent(next)}`);
      return;
    }
    router.replace(next);
    router.refresh();
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input {...control} {...form.register("email")} type="email" autoComplete="email" />
        )}
      </FormField>
      <FormField
        label="Password"
        error={errors.password?.message}
        action={
          <Link href="/forgot-password" className="text-xs text-muted-foreground hover:underline">
            Forgot password?
          </Link>
        }
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...form.register("password")}
            autoComplete="current-password"
          />
        )}
      </FormField>
      <Button type="submit" className="w-full" pending={isSubmitting || leaving}>
        Sign in
      </Button>
    </form>
  );
}
