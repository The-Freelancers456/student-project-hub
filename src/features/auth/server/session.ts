import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { HOME_PATH, SIGN_IN_PATH } from "@/lib/constants";
import { auth } from "@/server/auth/auth";

/** Memoised per request, so layouts and pages share one lookup. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/**
 * The authorisation check for pages, actions and handlers. The proxy only
 * redirects early; it is not a security boundary.
 */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect(SIGN_IN_PATH);
  return session;
}

export async function redirectIfSignedIn() {
  if (await getSession()) redirect(HOME_PATH);
}
