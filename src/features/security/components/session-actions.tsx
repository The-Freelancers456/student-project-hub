"use client";

import { Button } from "@/components/ui/button";
import { revokeOtherSessionsAction, revokeSessionAction } from "@/features/security/actions";
import { useAction } from "@/components/use-action";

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
