import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-2xl glass p-6", className)} {...props} />;
}

export function CardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-5 space-y-1">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </header>
  );
}
