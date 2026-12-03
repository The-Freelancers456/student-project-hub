import { randomUUID } from "node:crypto";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { saveProfile, findProfile } from "../../src/features/profile/server/profile-repository";
import { toProfileData } from "../../src/features/profile/schemas";
import {
  deleteSession,
  listActiveSessions,
} from "../../src/features/security/server/security-repository";
import { db } from "../../src/server/db";
import { auth } from "../../src/server/auth/auth";
import { createBrowser, ORIGIN } from "../support/auth-client";
import { waitForMailLink } from "../support/mail";
import { totp } from "../support/totp";

const PASSWORD = "correct-horse-battery";
const outbox = process.env.MAIL_OUTBOX_DIR!;
const uniqueEmail = () => `student-${randomUUID()}@example.test`;

const signIn = (browser: ReturnType<typeof createBrowser>, email: string, password = PASSWORD) =>
  browser.request("/sign-in/email", { body: { email, password } });

async function signUpVerified(email = uniqueEmail()) {
  const browser = createBrowser();
  await browser.request("/sign-up/email", { body: { name: "Asha", email, password: PASSWORD } });
  await browser.request(await waitForMailLink(outbox, email, /Verify/));
  await signIn(browser, email);
  const user = await browser.sessionUser();
  return { browser, email, userId: user!.id };
}

async function enableTwoFactor(browser: ReturnType<typeof createBrowser>) {
  const enabled = await browser.request("/two-factor/enable", { body: { password: PASSWORD } });
  const { totpURI, backupCodes } = enabled.body as unknown as {
    totpURI: string;
    backupCodes: string[];
  };
  const secret = new URL(totpURI).searchParams.get("secret")!;
  const verified = await browser.request("/two-factor/verify-totp", {
    body: { code: totp(secret) },
  });
  expect(verified.status).toBe(200);
  return { secret, backupCodes };
}

afterAll(async () => {
  await db.user.deleteMany({ where: { email: { endsWith: "@example.test" } } });
  await db.rateLimit.deleteMany();
  await db.$disconnect();
});

describe("email sign-up and verification", () => {
  it("refuses sign-in until the email is verified", async () => {
    const email = uniqueEmail();
    const browser = createBrowser();
    const signUp = await browser.request("/sign-up/email", {
      body: { name: "Asha", email, password: PASSWORD },
    });
    expect(signUp.status).toBe(200);
    expect(await browser.sessionUser()).toBeNull();

    const early = await signIn(browser, email);
    expect(early.status).toBe(403);
    expect(early.body).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });

    await browser.request(await waitForMailLink(outbox, email, /Verify/));
    expect((await signIn(browser, email)).status).toBe(200);
    expect(await browser.sessionUser()).toMatchObject({ email });
  });

  it("does not reveal that an email is already registered", async () => {
    const { email } = await signUpVerified();
    const again = await createBrowser().request("/sign-up/email", {
      body: { name: "Intruder", email, password: "another-password-1" },
    });
    expect(again.status).toBe(200);
    expect(await db.user.count({ where: { email } })).toBe(1);
  });

  it("rejects short passwords on the server", async () => {
    const result = await createBrowser().request("/sign-up/email", {
      body: { name: "Asha", email: uniqueEmail(), password: "short" },
    });
    expect(result.status).toBe(400);
  });

  it("ignores attempts to set a privileged field at sign-up", async () => {
    const email = uniqueEmail();
    await createBrowser().request("/sign-up/email", {
      body: { name: "Asha", email, password: PASSWORD, platformRole: "SUPER_ADMIN" },
    });
    const user = await db.user.findUnique({ where: { email } });
    expect(user?.platformRole ?? "USER").toBe("USER");
  });
});

describe("password reset", () => {
  it("revokes existing sessions and cannot reuse the token", async () => {
    const { browser, email } = await signUpVerified();
    const visitor = createBrowser();
    await visitor.request("/request-password-reset", {
      body: { email, redirectTo: "/reset-password" },
    });
    const link = await waitForMailLink(outbox, email, /Reset/);
    const redirect = await visitor.request(link);
    const token = new URL(redirect.location!, ORIGIN).searchParams.get("token")!;

    const body = { token, newPassword: "a-brand-new-password" };
    expect((await visitor.request("/reset-password", { body })).status).toBe(200);
    expect(await browser.sessionUser()).toBeNull();
    expect((await visitor.request("/reset-password", { body })).status).toBe(400);
    expect((await signIn(visitor, email)).status).toBe(401);
    expect((await signIn(visitor, email, body.newPassword)).status).toBe(200);
  });
});

describe("two-factor authentication", () => {
  it("gives no session until the second factor is verified", async () => {
    const { browser, email } = await signUpVerified();
    const { secret, backupCodes } = await enableTwoFactor(browser);

    const fresh = createBrowser();
    const first = await signIn(fresh, email);
    expect(first.body).toMatchObject({ twoFactorRedirect: true });
    expect(await fresh.sessionUser()).toBeNull();

    const verified = await fresh.request("/two-factor/verify-totp", {
      body: { code: totp(secret) },
    });
    expect(verified.status).toBe(200);
    expect(await fresh.sessionUser()).toMatchObject({ email });

    const recovery = createBrowser();
    await signIn(recovery, email);
    const used = await recovery.request("/two-factor/verify-backup-code", {
      body: { code: backupCodes[0] },
    });
    expect(used.status).toBe(200);

    const replay = createBrowser();
    await signIn(replay, email);
    const second = await replay.request("/two-factor/verify-backup-code", {
      body: { code: backupCodes[0] },
    });
    expect(second.status).not.toBe(200);
    expect(await replay.sessionUser()).toBeNull();
  });

  it("refuses to create a session through an unlisted path", async () => {
    const { browser, userId } = await signUpVerified();
    await enableTwoFactor(browser);
    const context = await auth.$context;
    await expect(context.internalAdapter.createSession(userId)).rejects.toThrow();
  });
});

describe("GitHub sign-in", () => {
  afterEach(() => vi.unstubAllGlobals());

  async function signInWithGitHub(email: string, githubId: number) {
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      const json = (body: unknown) => Response.json(body);
      if (url.pathname === "/login/oauth/access_token") {
        return json({ access_token: "provider-token", token_type: "bearer", scope: "user:email" });
      }
      if (url.pathname === "/user/emails") {
        return json([{ email, primary: true, verified: true, visibility: "public" }]);
      }
      if (url.pathname === "/user") {
        return json({ id: githubId, login: "asha", name: "Asha", email, avatar_url: "" });
      }
      throw new Error(`Unexpected request to ${url.host}${url.pathname}`);
    });

    const browser = createBrowser();
    const start = await browser.request("/sign-in/social", {
      body: { provider: "github", callbackURL: "/dashboard", errorCallbackURL: "/sign-in" },
    });
    const state = new URL((start.body as unknown as { url: string }).url).searchParams.get("state");
    const callback = await browser.request(`/callback/github?code=abc&state=${state}`);
    return { browser, callback };
  }

  it("creates an account and a session, storing provider tokens encrypted", async () => {
    const email = uniqueEmail();
    const { browser, callback } = await signInWithGitHub(email, Date.now());
    expect(callback.location).toContain("/dashboard");
    expect(await browser.sessionUser()).toMatchObject({ email });

    const account = await db.account.findFirst({ where: { user: { email } } });
    expect(account?.accessToken).toBeTruthy();
    expect(account?.accessToken).not.toBe("provider-token");
  });

  it("cannot be used to skip two-factor authentication", async () => {
    const { browser, email, userId } = await signUpVerified();
    await enableTwoFactor(browser);
    const before = await db.session.count({ where: { userId } });

    const attempt = await signInWithGitHub(email, Date.now() + 1);
    expect(attempt.callback.location).toContain("TWO_FACTOR_PASSWORD_REQUIRED");
    expect(await attempt.browser.sessionUser()).toBeNull();
    expect(await db.session.count({ where: { userId } })).toBe(before);
  });
});

describe("request protection", () => {
  it("rate limits repeated password guesses", async () => {
    const { email } = await signUpVerified();
    const attacker = createBrowser();
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 7; attempt++) {
      statuses.push((await signIn(attacker, email, "wrong-password-here")).status);
    }
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses.at(-1)).toBe(429);
  });

  it("rejects a cookie-bearing request from another origin", async () => {
    const { browser } = await signUpVerified();
    const cookie = [...browser.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    const response = await auth.handler(
      new Request(`${ORIGIN}/api/auth/revoke-sessions`, {
        method: "POST",
        headers: { cookie, origin: "https://evil.example", "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(403);
    expect(await browser.sessionUser()).not.toBeNull();
  });
});

describe("account data isolation", () => {
  it("cannot revoke another user's session", async () => {
    const victim = await signUpVerified();
    const attacker = await signUpVerified();
    const [target] = await listActiveSessions(victim.userId);

    expect(await deleteSession(attacker.userId, target!.id)).toBe(false);
    expect(await victim.browser.sessionUser()).not.toBeNull();
    expect(target).not.toHaveProperty("token");
  });

  it("saves and updates a profile", async () => {
    const { userId } = await signUpVerified();
    const input = {
      name: "Asha R",
      rollNumber: "21CS001",
      batchYear: "2027",
      semester: "7",
      phone: "",
      bio: "",
      skills: "React, SQL, react",
      githubUrl: "",
      linkedinUrl: "",
    };
    await saveProfile(userId, toProfileData(input));
    await saveProfile(userId, toProfileData({ ...input, semester: "8" }));
    expect(await findProfile(userId)).toMatchObject({ semester: 8, skills: ["react", "SQL"] });
  });
});

describe("database constraints", () => {
  it("rejects a comment without exactly one target", async () => {
    await expect(db.comment.create({ data: { body: {}, plainText: "orphan" } })).rejects.toThrow();
  });
});
