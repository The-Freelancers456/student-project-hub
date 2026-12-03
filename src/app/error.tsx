"use client";

import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="space-y-4">
        <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden />
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">
          Try again. {error.digest && `Reference: ${error.digest}`}
        </p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
