import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { SocialButtons } from "@/features/auth/components/social-buttons";
import { authErrorFromQuery } from "@/features/auth/error-messages";
import { redirectIfSignedIn } from "@/features/auth/server/session";
import { safeRedirectPath } from "@/lib/redirect";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { socialProviderIds } from "@/server/auth/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  await redirectIfSignedIn();
  const params = await searchParams;
  const next = safeRedirectPath(firstParam(params.next));

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to continue your project."
      footer={
        <>
          New here?{" "}
          <Link href="/sign-up" className="font-medium text-foreground underline">
            Create an account
          </Link>
        </>
      }
    >
      {firstParam(params.reset) === "1" && (
        <Alert tone="success">Password updated. Sign in with your new password.</Alert>
      )}
      <SocialButtons providers={socialProviderIds} callbackURL={next} />
      <SignInForm next={next} initialError={authErrorFromQuery(firstParam(params.error))} />
    </AuthCard>
  );
}
