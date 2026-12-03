/**
 * Better Auth asks for a second factor only on password sign-in. Any other path
 * that creates a session for a 2FA user would skip it, so this list fails closed:
 * a newly added sign-in method is refused until it is reviewed and listed here.
 */
const TWO_FACTOR_SAFE_PATHS = ["/sign-in/email", "/two-factor/", "/change-password"];

export type SessionDenial = "ACCOUNT_SUSPENDED" | "TWO_FACTOR_PASSWORD_REQUIRED";

export function sessionDenial(
  user: { twoFactorEnabled: boolean; suspendedAt: Date | null },
  path: string | undefined,
): SessionDenial | null {
  if (user.suspendedAt) return "ACCOUNT_SUSPENDED";
  if (!user.twoFactorEnabled) return null;

  const safe = TWO_FACTOR_SAFE_PATHS.some((allowed) =>
    allowed.endsWith("/") ? path?.startsWith(allowed) : path === allowed,
  );
  return safe ? null : "TWO_FACTOR_PASSWORD_REQUIRED";
}
