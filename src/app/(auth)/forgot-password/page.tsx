import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/features/auth/components/auth-card";
import { EmailRequestForm } from "@/features/auth/components/email-request-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter your email and we will send a reset link."
      footer={
        <Link href="/sign-in" className="font-medium text-foreground underline">
          Back to sign in
        </Link>
      }
    >
      <EmailRequestForm variant="reset" />
    </AuthCard>
  );
}
