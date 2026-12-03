import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/features/auth/components/auth-card";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { SocialButtons } from "@/features/auth/components/social-buttons";
import { redirectIfSignedIn } from "@/features/auth/server/session";
import { HOME_PATH } from "@/lib/constants";
import { socialProviderIds } from "@/server/auth/auth";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage() {
  await redirectIfSignedIn();

  return (
    <AuthCard
      title="Create your account"
      description="Plan, build and submit your project in one place."
      footer={
        <>
          Already registered?{" "}
          <Link href="/sign-in" className="font-medium text-foreground underline">
            Sign in
          </Link>
        </>
      }
    >
      <SocialButtons providers={socialProviderIds} callbackURL={HOME_PATH} />
      <SignUpForm />
    </AuthCard>
  );
}
