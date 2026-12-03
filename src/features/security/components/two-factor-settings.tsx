"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { passwordOnlySchema, totpSchema } from "@/features/auth/schemas";

type Intent = "enable" | "disable" | "codes";

type Step =
  | { name: "idle" }
  | { name: "password"; intent: Intent }
  | { name: "scan"; uri: string; codes: string[] }
  | { name: "codes"; codes: string[] };

function PasswordStep({
  intent,
  onDone,
  onCancel,
}: {
  intent: Intent;
  onDone: (step: Step) => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const form = useForm({
    resolver: zodResolver(passwordOnlySchema),
    defaultValues: { password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ password }) => {
    setError(undefined);
    if (intent === "enable") {
      const result = await authClient.twoFactor.enable({ password });
      if (result.error) return setError(authErrorMessage(result.error));
      if (!("totpURI" in result.data)) return setError(authErrorMessage(null));
      return onDone({ name: "scan", uri: result.data.totpURI, codes: result.data.backupCodes });
    }
    if (intent === "disable") {
      const result = await authClient.twoFactor.disable({ password });
      if (result.error) return setError(authErrorMessage(result.error));
      toast.success("Two-factor authentication is off.");
      router.refresh();
      return onDone({ name: "idle" });
    }
    const result = await authClient.twoFactor.generateBackupCodes({ password });
    if (result.error) return setError(authErrorMessage(result.error));
    return onDone({ name: "codes", codes: result.data.backupCodes });
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="max-w-sm space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <FormField label="Confirm your password" error={errors.password?.message}>
        {(control) => (
          <PasswordInput
            {...control}
            {...form.register("password")}
            autoComplete="current-password"
          />
        )}
      </FormField>
      <div className="flex gap-2">
        <Button type="submit" pending={isSubmitting}>
          Continue
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function ScanStep({ uri, onVerified }: { uri: string; onVerified: () => void }) {
  const [error, setError] = useState<string>();
  const form = useForm({ resolver: zodResolver(totpSchema), defaultValues: { code: "" } });
  const { errors, isSubmitting } = form.formState;
  const secret = new URL(uri).searchParams.get("secret");

  const submit = form.handleSubmit(async ({ code }) => {
    setError(undefined);
    const result = await authClient.twoFactor.verifyTotp({ code });
    if (result.error) return setError(authErrorMessage(result.error));
    onVerified();
  });

  return (
    <div className="space-y-4">
      <p className="text-sm">Scan this with an authenticator app, then enter the 6-digit code.</p>
      <div className="inline-block rounded-xl bg-white p-4">
        <QRCodeSVG value={uri} size={176} title="Authenticator setup QR code" />
      </div>
      <p className="text-xs text-muted-foreground">
        Cannot scan? Enter this key manually:{" "}
        <code data-testid="totp-secret" className="break-all text-foreground">
          {secret}
        </code>
      </p>
      <form onSubmit={submit} method="post" noValidate className="max-w-sm space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <FormField label="Authentication code" error={errors.code?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register("code")}
              inputMode="numeric"
              autoComplete="one-time-code"
            />
          )}
        </FormField>
        <Button type="submit" pending={isSubmitting}>
          Turn on two-factor authentication
        </Button>
      </form>
    </div>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      toast.success("Backup codes copied.");
    } catch {
      toast.error("Copy failed. Select the codes and copy them manually.");
    }
  }

  return (
    <div className="space-y-4">
      <Alert>Save these backup codes now. Each works once, and they are not shown again.</Alert>
      <ul data-testid="backup-codes" className="grid max-w-sm grid-cols-2 gap-2 font-mono text-sm">
        {codes.map((code) => (
          <li key={code} className="rounded-md bg-muted px-3 py-1.5">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={copy}>
          Copy codes
        </Button>
        <Button type="button" onClick={onDone}>
          I have saved them
        </Button>
      </div>
    </div>
  );
}

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "idle" });
  const idle = () => setStep({ name: "idle" });

  switch (step.name) {
    case "password":
      return <PasswordStep intent={step.intent} onDone={setStep} onCancel={idle} />;
    case "scan":
      return (
        <ScanStep uri={step.uri} onVerified={() => setStep({ name: "codes", codes: step.codes })} />
      );
    case "codes":
      return (
        <BackupCodes
          codes={step.codes}
          onDone={() => {
            idle();
            router.refresh();
          }}
        />
      );
    case "idle":
      return (
        <div className="space-y-4">
          <Alert tone={enabled ? "success" : "info"}>
            Two-factor authentication is {enabled ? "on" : "off"}.
            {enabled && " Sign in with your email and password; social sign-in is disabled."}
          </Alert>
          <div className="flex flex-wrap gap-2">
            {enabled ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setStep({ name: "password", intent: "codes" })}
                >
                  New backup codes
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setStep({ name: "password", intent: "disable" })}
                >
                  Turn off
                </Button>
              </>
            ) : (
              <Button onClick={() => setStep({ name: "password", intent: "enable" })}>
                Set up two-factor authentication
              </Button>
            )}
          </div>
        </div>
      );
  }
}
