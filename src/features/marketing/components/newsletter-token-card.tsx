"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { confirmSubscriptionAction, unsubscribeAction } from "@/features/marketing/actions";
import type { ActionResult } from "@/lib/action-result";

const intents = {
  confirm: {
    title: "Confirm your subscription",
    button: "Confirm subscription",
    action: confirmSubscriptionAction,
  },
  unsubscribe: { title: "Unsubscribe", button: "Unsubscribe me", action: unsubscribeAction },
};

/** Changes happen on a button press, so email link scanners cannot trigger them. */
export function NewsletterTokenCard({
  intent,
  token,
}: {
  intent: keyof typeof intents;
  token: string;
}) {
  const { title, button, action } = intents[intent];
  const [result, setResult] = useState<ActionResult>();
  const [pending, startTransition] = useTransition();

  const run = () =>
    startTransition(async () => {
      try {
        setResult(await action(token));
      } catch {
        setResult({ ok: false, message: "Could not reach the server. Check your connection." });
      }
    });

  return (
    <Card className="mx-auto my-20 w-full max-w-md space-y-4 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      {result && <Alert tone={result.ok ? "success" : "error"}>{result.message}</Alert>}
      {!result?.ok && (
        <Button type="button" onClick={run} pending={pending}>
          {button}
        </Button>
      )}
      <p>
        <Button asChild variant="link" size="inline">
          <Link href="/">Back to the home page</Link>
        </Button>
      </p>
    </Card>
  );
}
