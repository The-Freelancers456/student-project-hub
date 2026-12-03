import { GraduationCap } from "lucide-react";
import Link from "next/link";

import { APP_NAME } from "@/lib/constants";

export function BrandMark() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-md shadow-primary/30">
      <GraduationCap className="size-4" aria-hidden />
    </span>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md font-semibold tracking-tight">
      <BrandMark />
      {APP_NAME}
    </Link>
  );
}
