"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { backupCodeSchema, totpSchema } from "@/features/auth/schemas";

type Method = "totp" | "backup";

function CodeForm({ method, next }: { method: Method; next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [trustDevice, setTrustDevice] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const form = useForm({
    resolver: zodResolver(method === "totp" ? totpSchema : backupCodeSchema),
    defaultValues: { code: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ code }) => {
    setError(undefined);
    const result =
      method === "totp"
        ? await authClient.twoFactor.verifyTotp({ code, trustDevice })
        : await authClient.twoFactor.verifyBackupCode({ code, trustDevice });
    if (result.error) {
      setError(authErrorMessage(result.error));
      return;
    }
    setLeaving(true);
    router.replace(next);
    router.refresh();
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <FormField
        label={method === "totp" ? "Authentication code" : "Backup code"}
        error={errors.code?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...form.register("code")}
            autoFocus
            autoComplete="one-time-code"
            inputMode={method === "totp" ? "numeric" : "text"}
            className="text-center tracking-widest"
          />
        )}
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={trustDevice}
          onChange={(event) => setTrustDevice(event.target.checked)}
          className="size-4 accent-primary"
        />
        Trust this device for 30 days
      </label>
      <Button type="submit" className="w-full" pending={isSubmitting || leaving}>
        Verify
      </Button>
    </form>
  );
}

export function TwoFactorForm({ next }: { next: string }) {
  const [method, setMethod] = useState<Method>("totp");

  return (
    <div className="space-y-4">
      <CodeForm key={method} method={method} next={next} />
      <Button
        type="button"
        variant="link"
        size="inline"
        className="w-full"
        onClick={() => setMethod(method === "totp" ? "backup" : "totp")}
      >
        {method === "totp" ? "Use a backup code instead" : "Use your authenticator app instead"}
      </Button>
    </div>
  );
}
