"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { SIGN_IN_PATH } from "@/lib/constants";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  // Server Components cannot rewrite cookies, so this request slides the session expiry.
  useEffect(() => {
    void authClient.getSession();
  }, []);

  async function signOut() {
    setPending(true);
    const result = await authClient.signOut();
    if (result.error) {
      toast.error("Could not sign out. Try again.");
      setPending(false);
      return;
    }
    router.replace(SIGN_IN_PATH);
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      pending={pending}
      aria-label="Sign out"
      title="Sign out"
      onClick={signOut}
    >
      {!pending && <LogOut aria-hidden />}
    </Button>
  );
}
