import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";

import { getMailer } from "@/server/adapters/mail";
import { passwordResetEmail, verificationEmail } from "@/server/auth/emails";
import { sessionDenial } from "@/server/auth/session-policy";
import { db } from "@/server/db";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { APP_NAME, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/constants";
import type { MailMessage } from "@/server/adapters/mail";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

const env = getEnv();

/**
 * Mail is not awaited: response time must not reveal whether an address exists,
 * and a mail outage must not fail the request. Users can ask for a new link.
 */
function deliver(message: MailMessage) {
  void getMailer()
    .send(message)
    .catch((error: unknown) =>
      logger.error("Email delivery failed", { subject: message.subject, error: String(error) }),
    );
}

export const auth = betterAuth({
  appName: APP_NAME,
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: HOUR,
    sendResetPassword: async ({ user, url }) => {
      deliver(passwordResetEmail({ to: user.email, name: user.name, url }));
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: false,
    expiresIn: HOUR,
    sendVerificationEmail: async ({ user, url }) => {
      deliver(verificationEmail({ to: user.email, name: user.name, url }));
    },
  },
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
      : {}),
    ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? { github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } }
      : {}),
  },
  account: { encryptOAuthTokens: true },
  // No cookie cache: revoking a session must take effect on the next request.
  session: { expiresIn: 7 * DAY, updateAge: DAY },
  rateLimit: {
    enabled: env.AUTH_RATE_LIMIT === "on",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/send-verification-email": { window: 300, max: 3 },
    },
  },
  advanced: {
    cookiePrefix: "sph",
    // Explicit, because the library turns these off when it detects a test run.
    disableCSRFCheck: false,
    disableOriginCheck: false,
    ipAddress: { ipAddressHeaders: [env.CLIENT_IP_HEADER] },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session, context) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { twoFactorEnabled: true, suspendedAt: true },
          });
          if (!user) return;

          const denial = sessionDenial(user, context?.path);
          if (denial) {
            throw new APIError("FORBIDDEN", { code: denial, message: denial });
          }
        },
      },
    },
  },
  // nextCookies must stay last so Server Actions can set cookies.
  plugins: [twoFactor({ issuer: APP_NAME }), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

export const socialProviderIds = Object.keys(auth.options.socialProviders ?? {}) as Array<
  "google" | "github"
>;
