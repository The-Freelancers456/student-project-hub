import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";
import { EmailRequestForm } from "@/features/auth/components/email-request-form";
import { authErrorFromQuery } from "@/features/auth/error-messages";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Verify email" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const error = authErrorFromQuery(firstParam(params.error));

  if (!error && firstParam(params.verified) === "1") {
    return (
      <AuthCard title="Email verified" description="Your account is ready.">
        <Button asChild className="w-full">
          <Link href="/sign-in">Continue to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Check your inbox" description="Open the link we sent to verify your email.">
      <MailCheck className="mx-auto size-10 text-primary" aria-hidden />
      {error && <Alert tone="error">{error}</Alert>}
      <EmailRequestForm variant="verification" defaultEmail={firstParam(params.email)} />
    </AuthCard>
  );
}
