import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/features/auth/components/auth-card";
import { TwoFactorForm } from "@/features/auth/components/two-factor-form";
import { redirectIfSignedIn } from "@/features/auth/server/session";
import { safeRedirectPath } from "@/lib/redirect";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Two-factor authentication" };

export default async function TwoFactorPage({ searchParams }: { searchParams: SearchParams }) {
  await redirectIfSignedIn();
  const next = safeRedirectPath(firstParam((await searchParams).next));

  return (
    <AuthCard
      title="Two-factor authentication"
      description="Confirm it is you to finish signing in."
      footer={
        <Link href="/sign-in" className="font-medium text-foreground underline">
          Back to sign in
        </Link>
      }
    >
      <TwoFactorForm next={next} />
    </AuthCard>
  );
}
