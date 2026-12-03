import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { requireSession } from "@/features/auth/server/session";
import { ChangePasswordForm } from "@/features/security/components/change-password-form";
import { SetPasswordButton } from "@/features/security/components/set-password-button";
import { TwoFactorSettings } from "@/features/security/components/two-factor-settings";
import { listSignInMethods } from "@/features/security/server/security-repository";

export const metadata: Metadata = { title: "Security" };

const methodNames: Record<string, string> = {
  credential: "Email and password",
  google: "Google",
  github: "GitHub",
};

export default async function SecurityPage() {
  const { user } = await requireSession();
  const methods = await listSignInMethods(user.id);
  const hasPassword = methods.includes("credential");

  return (
    <>
      <PageHeader title="Security" description="Protect your account." />
      <Card>
        <CardHeader
          title="Password"
          description={`Sign-in methods: ${methods.map((id) => methodNames[id] ?? id).join(", ")}`}
        />
        {hasPassword ? <ChangePasswordForm /> : <SetPasswordButton email={user.email} />}
      </Card>
      <Card>
        <CardHeader
          title="Two-factor authentication"
          description="Require a code from your phone when signing in."
        />
        {hasPassword ? (
          <TwoFactorSettings enabled={Boolean(user.twoFactorEnabled)} />
        ) : (
          <p className="text-sm text-muted-foreground">Set a password first to use this.</p>
        )}
      </Card>
    </>
  );
}
