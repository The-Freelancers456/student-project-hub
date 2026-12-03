"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";

export function SetPasswordButton({ email }: { email: string }) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string }>();

  async function send() {
    setPending(true);
    const result = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setStatus(
      result.error
        ? { tone: "error", message: authErrorMessage(result.error) }
        : { tone: "success", message: `Check ${email} for a link to set your password.` },
    );
    setPending(false);
  }

  return (
    <div className="space-y-3">
      {status && <Alert tone={status.tone}>{status.message}</Alert>}
      <Button type="button" variant="outline" pending={pending} onClick={send}>
        Email me a link to set a password
      </Button>
    </div>
  );
}
