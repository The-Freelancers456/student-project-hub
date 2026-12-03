"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { revokeOtherSessionsAction, revokeSessionAction } from "@/features/security/actions";
import type { ActionResult } from "@/lib/action-result";

function useAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("Could not reach the server. Check your connection.");
      }
    });
  return { pending, run };
}

export function RevokeSessionButton({ sessionId, label }: { sessionId: string; label: string }) {
  const { pending, run } = useAction();
  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      pending={pending}
      aria-label={`Revoke session: ${label}`}
      onClick={() => run(() => revokeSessionAction(sessionId))}
    >
      Revoke
    </Button>
  );
}

export function RevokeOtherSessionsButton() {
  const { pending, run } = useAction();
  return (
    <Button
      type="button"
      variant="outline"
      pending={pending}
      onClick={() => run(revokeOtherSessionsAction)}
    >
      Sign out all other sessions
    </Button>
  );
}
