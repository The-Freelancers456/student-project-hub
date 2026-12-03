"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";

/** Shared submit behaviour: failures stay in the form, successes become a toast. */
export function useSubmit<T>(action: (values: T) => Promise<ActionResult>, onSuccess?: () => void) {
  const router = useRouter();
  const [error, setError] = useState<string>();

  const submit = async (values: T) => {
    setError(undefined);
    try {
      const result = await action(values);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success(result.message);
      if (result.href) router.push(result.href);
      onSuccess?.();
    } catch {
      setError("Could not reach the server. Check your connection.");
    }
  };

  return { submit, error };
}
