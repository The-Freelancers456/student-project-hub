const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "The email or password is incorrect.",
  EMAIL_NOT_VERIFIED: "Verify your email first. We have sent you a new link.",
  INVALID_PASSWORD: "The password is incorrect.",
  INVALID_CODE: "That code is not valid. Try again.",
  INVALID_BACKUP_CODE: "That backup code is not valid or was already used.",
  INVALID_TWO_FACTOR_COOKIE: "Your sign-in attempt expired. Sign in again.",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "Too many attempts. Sign in again.",
  INVALID_TOKEN: "This link is invalid or has expired. Request a new one.",
  TOKEN_EXPIRED: "This link has expired. Request a new one.",
  PASSWORD_TOO_SHORT: "The password is too short.",
  PASSWORD_TOO_LONG: "The password is too long.",
  TWO_FACTOR_PASSWORD_REQUIRED:
    "This account uses two-factor authentication. Sign in with your email and password.",
  ACCOUNT_SUSPENDED: "This account is suspended. Contact your administrator.",
  account_not_linked:
    "An account with this email already exists. Sign in with your password first.",
};

const FALLBACK = "Something went wrong. Please try again.";

export function authErrorMessage(error: { code?: string; status?: number } | null | undefined) {
  if (!error) return FALLBACK;
  if (error.status === 429) return "Too many requests. Wait a minute and try again.";
  return (error.code && messages[error.code]) || FALLBACK;
}

/** For `?error=` codes that arrive on redirects. Unknown codes are never echoed. */
export function authErrorFromQuery(code: string | undefined) {
  return code ? authErrorMessage({ code }) : undefined;
}
