"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";

/** Runs a server action from a button, reporting the outcome as a toast. */
export function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) toast.success(result.message);
        else toast.error(result.message);
        if (result.ok && result.href) router.push(result.href);
      } catch {
        toast.error("Could not reach the server. Check your connection.");
      }
    });
  return { pending, run };
}
