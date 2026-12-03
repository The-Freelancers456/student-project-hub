"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { authErrorMessage } from "@/features/auth/error-messages";
import { SIGN_IN_PATH } from "@/lib/constants";

const labels = { google: "Google", github: "GitHub" } as const;

export type SocialProvider = keyof typeof labels;

export function SocialButtons({
  providers,
  callbackURL,
}: {
  providers: SocialProvider[];
  callbackURL: string;
}) {
  const [pending, setPending] = useState<SocialProvider>();
  const [error, setError] = useState<string>();

  if (providers.length === 0) return null;

  async function signIn(provider: SocialProvider) {
    setPending(provider);
    setError(undefined);
    const result = await authClient.signIn.social({
      provider,
      callbackURL,
      errorCallbackURL: SIGN_IN_PATH,
    });
    if (result.error) {
      setError(authErrorMessage(result.error));
      setPending(undefined);
    }
  }

  return (
    <div className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}
      {providers.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="outline"
          className="w-full"
          pending={pending === provider}
          disabled={Boolean(pending)}
          onClick={() => signIn(provider)}
        >
          Continue with {labels[provider]}
        </Button>
      ))}
      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
