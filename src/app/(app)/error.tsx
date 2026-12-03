"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** Keeps the sidebar usable when one page fails. */
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">This page could not load</h1>
      <Alert tone="error">Something went wrong on our side. Try again.</Alert>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
