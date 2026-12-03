import { HOME_PATH } from "@/lib/constants";

/** Accepts only same-origin paths, so `?next=` cannot send users elsewhere. */
export function safeRedirectPath(value: unknown, fallback: string = HOME_PATH): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;

  const base = "http://internal.invalid";
  try {
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    const path = `${url.pathname}${url.search}${url.hash}`;
    return path.startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}
