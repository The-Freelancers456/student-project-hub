import { GraduationCap } from "lucide-react";
import Link from "next/link";

import { APP_NAME } from "@/lib/constants";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-4" aria-hidden />
      </span>
      {APP_NAME}
    </Link>
  );
}
