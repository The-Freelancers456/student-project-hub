import type { ReactNode } from "react";

import { FadeIn } from "@/components/fade-in";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <FadeIn className="w-full max-w-sm">
      <div className="space-y-6 rounded-2xl glass p-7">
        <header className="space-y-1.5 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </header>
        {children}
      </div>
      {footer && <p className="mt-5 text-center text-sm text-muted-foreground">{footer}</p>}
    </FadeIn>
  );
}
