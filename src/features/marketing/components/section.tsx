import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionProps {
  id: string;
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}

export function Section({ id, title, description, className, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24", className)}
    >
      <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
        <h2 id={`${id}-title`} className="text-3xl font-semibold tracking-tight text-balance">
          {title}
        </h2>
        {description && <p className="text-pretty text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
