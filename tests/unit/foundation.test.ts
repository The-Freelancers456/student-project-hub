import { describe, expect, it } from "vitest";

import { authErrorFromQuery, authErrorMessage } from "../../src/features/auth/error-messages";
import { resetPasswordSchema, signInSchema, totpSchema } from "../../src/features/auth/schemas";
import { profileSchema, toProfileData } from "../../src/features/profile/schemas";
import { contentSecurityPolicy } from "../../src/lib/csp";
import { contactSchema, newsletterTokenSchema } from "../../src/features/marketing/schemas";
import { contactNotificationEmail } from "../../src/features/marketing/server/emails";
import { structuredData } from "../../src/features/marketing/structured-data";
import { clientIp } from "../../src/lib/client-ip";
import { initials } from "../../src/lib/initials";
import { safeRedirectPath } from "../../src/lib/redirect";
import { describeUserAgent } from "../../src/lib/user-agent";
import { createMailer } from "../../src/server/adapters/mail";
import { verificationEmail } from "../../src/server/auth/emails";
import { sessionDenial } from "../../src/server/auth/session-policy";
import { parseEnv } from "../../src/server/env.schema";

const baseEnv = {
  DATABASE_URL: "postgresql://localhost:5432/app",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("environment", () => {
  it("accepts the minimum configuration", () => {
    expect(parseEnv(baseEnv)).toMatchObject({ MAIL_TRANSPORT: "console", AUTH_RATE_LIMIT: "on" });
  });

  it.each([
    [{ BETTER_AUTH_SECRET: "short" }, "BETTER_AUTH_SECRET"],
    [{ MAIL_TRANSPORT: "smtp" }, "SMTP_URL"],
    [{ GITHUB_CLIENT_ID: "id" }, "GITHUB_CLIENT_SECRET"],
    [{ DATABASE_URL: "mysql://localhost/app" }, "DATABASE_URL"],
  ])("rejects %o", (override, field) => {
    expect(() => parseEnv({ ...baseEnv, ...override })).toThrow(field);
  });
});

describe("safeRedirectPath", () => {
  it("keeps local paths", () => {
    expect(safeRedirectPath("/settings/profile?tab=1")).toBe("/settings/profile?tab=1");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/..//evil.example",
    "javascript:alert(1)",
    "",
    undefined,
  ])("falls back for %j", (value) => {
    expect(safeRedirectPath(value)).toBe("/dashboard");
  });
});

describe("session policy", () => {
  const user = { twoFactorEnabled: true, suspendedAt: null };

  it.each(["/sign-in/email", "/two-factor/verify-totp", "/change-password"])(
    "allows %s for 2FA users",
    (path) => expect(sessionDenial(user, path)).toBeNull(),
  );

  it.each(["/callback/:id", "/sign-in/social", "/magic-link/verify", undefined])(
    "refuses %s for 2FA users",
    (path) => expect(sessionDenial(user, path)).toBe("TWO_FACTOR_PASSWORD_REQUIRED"),
  );

  it("allows any path without 2FA and none when suspended", () => {
    expect(sessionDenial({ ...user, twoFactorEnabled: false }, "/callback/:id")).toBeNull();
    expect(sessionDenial({ ...user, suspendedAt: new Date() }, "/sign-in/email")).toBe(
      "ACCOUNT_SUSPENDED",
    );
  });
});

describe("form schemas", () => {
  it("normalises email addresses", () => {
    expect(signInSchema.parse({ email: "  A@Example.COM ", password: "x" }).email).toBe(
      "a@example.com",
    );
  });

  it("requires matching passwords and six-digit codes", () => {
    const mismatch = { password: "abcdefghij", confirmPassword: "abcdefghik" };
    expect(resetPasswordSchema.safeParse(mismatch).success).toBe(false);
    expect(totpSchema.safeParse({ code: "12345a" }).success).toBe(false);
  });

  const profile = {
    name: "Asha",
    rollNumber: "",
    batchYear: "",
    semester: "",
    phone: "",
    bio: "",
    skills: "",
    githubUrl: "",
    linkedinUrl: "",
  };

  it("converts blank profile fields to null", () => {
    expect(toProfileData(profileSchema.parse(profile)).profile).toMatchObject({
      batchYear: null,
      skills: [],
    });
  });

  it.each([
    { githubUrl: "javascript:alert(1)" },
    { githubUrl: "https://github.com.evil.example/a" },
    { linkedinUrl: "http://linkedin.com/in/a" },
    { semester: "13" },
    { batchYear: "20x7" },
  ])("rejects %o", (override) => {
    expect(profileSchema.safeParse({ ...profile, ...override }).success).toBe(false);
  });
});

describe("output safety", () => {
  it("escapes names in email HTML", () => {
    const mail = verificationEmail({
      to: "a@example.test",
      name: "<img src=x>",
      url: "http://localhost/?a=1&b=2",
    });
    expect(mail.html).not.toContain("<img");
    expect(mail.html).toContain("a=1&amp;b=2");
  });

  it("never logs email bodies in production", async () => {
    const lines: string[] = [];
    const original = console.warn;
    console.warn = (line: string) => void lines.push(line);
    try {
      await createMailer(parseEnv({ ...baseEnv, NODE_ENV: "production" })).send({
        to: "a@example.test",
        subject: "Reset",
        text: "secret-link",
        html: "secret-link",
      });
    } finally {
      console.warn = original;
    }
    expect(lines.join()).not.toContain("secret-link");
  });

  it("does not echo unknown error codes", () => {
    expect(authErrorFromQuery("<script>")).toBe("Something went wrong. Please try again.");
    expect(authErrorMessage({ status: 429 })).toContain("Too many requests");
  });

  it("builds a nonce-based CSP without eval in production", () => {
    const policy = contentSecurityPolicy("abc", false);
    expect(policy).toContain("'nonce-abc'");
    expect(policy).not.toContain("unsafe-eval");
  });

  it("builds avatar initials", () => {
    expect(initials("Asha Devi Raman")).toBe("AR");
    expect(initials("asha")).toBe("A");
    expect(initials("   ")).toBe("?");
  });

  it("labels devices", () => {
    expect(describeUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/130 Safari/537")).toBe(
      "Chrome on macOS",
    );
    expect(describeUserAgent(null)).toBe("Unknown device");
  });
});

describe("marketing", () => {
  it("normalises contact input and rejects short messages", () => {
    const input = { name: " Asha ", email: " ASHA@Example.com ", message: "Hello there, team" };
    expect(contactSchema.parse({ ...input, website: "" })).toMatchObject({
      name: "Asha",
      email: "asha@example.com",
    });
    expect(contactSchema.safeParse({ ...input, message: "hi", website: "" }).success).toBe(false);
    expect(newsletterTokenSchema.safeParse("../etc").success).toBe(false);
  });

  it("escapes visitor text in notification email", () => {
    const mail = contactNotificationEmail({
      to: "ops@example.test",
      name: "<b>x</b>",
      email: "x@example.test",
      message: "<script>alert(1)</script>",
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).not.toContain("<b>x</b>");
  });

  it("keeps structured data inside its script tag", () => {
    expect(structuredData("</script>")).not.toContain("</script>");
  });

  it("takes the first address from the IP header", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(clientIp(headers, "x-forwarded-for")).toBe("203.0.113.7");
    expect(clientIp(new Headers(), "x-forwarded-for")).toBe("unknown");
  });
});
