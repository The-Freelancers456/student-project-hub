import { auth } from "../../src/server/auth/auth";

export const ORIGIN = "http://localhost:3000";

let addressCounter = 0;

/** A browser-like caller of the real HTTP handler: keeps cookies and a unique IP. */
export function createBrowser() {
  const cookies = new Map<string, string>();
  const ip = `10.${process.pid % 200}.${Date.now() % 200}.${++addressCounter}`;

  async function request(path: string, init: { method?: string; body?: unknown } = {}) {
    const headers = new Headers({ origin: ORIGIN, "x-forwarded-for": ip });
    if (cookies.size) {
      headers.set("cookie", [...cookies].map(([name, value]) => `${name}=${value}`).join("; "));
    }
    if (init.body) headers.set("content-type", "application/json");

    const url = path.startsWith("http") ? path : `${ORIGIN}/api/auth${path}`;
    const response = await auth.handler(
      new Request(url, {
        method: init.method ?? (init.body ? "POST" : "GET"),
        headers,
        body: init.body ? JSON.stringify(init.body) : undefined,
      }),
    );

    for (const cookie of response.headers.getSetCookie()) {
      const [pair = ""] = cookie.split(";");
      const separator = pair.indexOf("=");
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (!value || /max-age=0/i.test(cookie)) cookies.delete(name);
      else cookies.set(name, value);
    }

    const text = await response.text();
    return {
      status: response.status,
      location: response.headers.get("location"),
      body: (text.startsWith("{") ? JSON.parse(text) : null) as Record<string, never> | null,
    };
  }

  const sessionUser = async () => {
    const result = await request("/get-session");
    return (result.body as { user?: { id: string; email: string } } | null)?.user ?? null;
  };

  return { request, sessionUser, cookies };
}
