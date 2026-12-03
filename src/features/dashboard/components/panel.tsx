import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PanelProps {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, description, className, children }: PanelProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("min-w-0 rounded-2xl glass p-5", className)}>
      <header className="mb-4 space-y-0.5">
        <h2 id={id} className="font-semibold tracking-tight">
          {title}
        </h2>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </header>
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center">
      <Icon className="size-6 text-muted-foreground" aria-hidden />
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
