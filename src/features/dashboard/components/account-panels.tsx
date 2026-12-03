import {
  CircleCheck,
  CircleDashed,
  FolderPlus,
  MonitorSmartphone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { Panel } from "./panel";

const actions = [
  { href: "/projects/new", label: "New project", icon: FolderPlus },
  { href: "/settings/profile", label: "Edit profile", icon: UserRound },
  { href: "/settings/security", label: "Security settings", icon: ShieldCheck },
  { href: "/settings/sessions", label: "Review sessions", icon: MonitorSmartphone },
];

export function QuickActions() {
  return (
    <Panel title="Quick actions">
      <ul className="grid gap-2">
        {actions.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition hover:bg-muted"
            >
              <Icon className="size-4 text-muted-foreground" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export interface SetupStep {
  label: string;
  done: boolean;
  href: string;
}

/** Disappears once everything is done. */
export function AccountSetup({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((step) => step.done).length;
  if (done === steps.length) return null;

  return (
    <Panel title="Account setup" description={`${done} of ${steps.length} complete`}>
      <ul className="grid gap-1 md:grid-cols-3">
        {steps.map((step) => {
          const Icon = step.done ? CircleCheck : CircleDashed;
          return (
            <li key={step.label}>
              <Link
                href={step.href}
                className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-muted"
              >
                <Icon
                  className={cn(
                    "size-5 shrink-0",
                    step.done ? "text-success" : "text-muted-foreground",
                  )}
                  aria-hidden
                />
                <span>{step.label}</span>
                <span className="sr-only">{step.done ? "(done)" : "(not done)"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
