import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const inputClasses =
  "border-input bg-background/60 placeholder:text-muted-foreground aria-invalid:border-destructive w-full rounded-lg border px-3 text-sm disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClasses, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(inputClasses, "min-h-24 py-2", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(inputClasses, "h-10 [&>option]:bg-popover", className)} {...props} />
  );
}
