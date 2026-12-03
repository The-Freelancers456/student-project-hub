import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { firstParam, type SearchParams } from "@/lib/search-params";

// The reset token is in the URL, so it must not leak through the Referer header.
export const metadata: Metadata = { title: "Reset password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const token = firstParam(params.token);
  const invalid = !token || Boolean(firstParam(params.error));

  return (
    <AuthCard title="Choose a new password" description="Other sessions will be signed out.">
      {invalid ? (
        <div className="space-y-4">
          <Alert tone="error">This reset link is invalid or has expired.</Alert>
          <Button asChild className="w-full">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      ) : (
        <ResetPasswordForm token={token} />
      )}
    </AuthCard>
  );
}
