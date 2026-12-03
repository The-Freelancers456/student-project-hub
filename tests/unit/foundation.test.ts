import { describe, expect, it } from "vitest";

import { authErrorFromQuery, authErrorMessage } from "../../src/features/auth/error-messages";
import { resetPasswordSchema, signInSchema, totpSchema } from "../../src/features/auth/schemas";
import { profileSchema, toProfileData } from "../../src/features/profile/schemas";
import { contentSecurityPolicy } from "../../src/lib/csp";
import {
  dueLabel,
  humanise,
  monthGrid,
  progress,
  weeklyCompletions,
} from "../../src/features/dashboard/metrics";
import { contactSchema, newsletterTokenSchema } from "../../src/features/marketing/schemas";
import { contactNotificationEmail } from "../../src/features/marketing/server/emails";
import { structuredData } from "../../src/features/marketing/structured-data";
import {
  assignableRoles,
  can,
  canRemove,
  invitableRoles,
} from "../../src/features/projects/policy";
import { projectSchema, toProjectData } from "../../src/features/projects/schemas";
import { findMentions } from "../../src/features/tasks/mentions";
import { byRank, planMove, rankBefore } from "../../src/features/tasks/ordering";
import { nextOccurrence } from "../../src/features/tasks/recurrence";
import { taskSchema } from "../../src/features/tasks/schemas";
import { zonedTime } from "../../src/lib/time";
import { clientIp } from "../../src/lib/client-ip";
import { initials } from "../../src/lib/initials";
import { safeRedirectPath } from "../../src/lib/redirect";
import { dateKey, resolveTimeZone } from "../../src/lib/time";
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

describe("dashboard metrics", () => {
  it("ignores cancelled tasks when measuring progress", () => {
    const groups = [
      { status: "DONE", count: 1 },
      { status: "TODO", count: 3 },
      { status: "CANCELLED", count: 6 },
    ];
    expect(progress(groups)).toEqual({ done: 1, total: 4, percent: 25 });
    expect(progress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it("buckets completions into weeks ending today", () => {
    const now = new Date("2026-12-03T10:00:00Z");
    const dates = ["2026-12-03", "2026-11-27", "2026-11-26", "2026-09-01"].map(
      (day) => new Date(`${day}T10:00:00Z`),
    );
    const counts = weeklyCompletions(dates, now, "UTC").map((week) => week.count);
    expect(counts).toEqual([0, 0, 0, 0, 0, 0, 1, 2]);
  });

  it("uses the viewer's calendar day", () => {
    const lateEvening = new Date("2026-12-03T20:00:00Z");
    expect(dateKey(lateEvening, "UTC")).toBe("2026-12-03");
    expect(dateKey(lateEvening, "Asia/Kolkata")).toBe("2026-12-04");
    expect(resolveTimeZone("Not/AZone")).toBe("UTC");
  });

  it("lays out a month from Monday", () => {
    const weeks = monthGrid("2026-12-03");
    expect(weeks[0]).toEqual([
      null,
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });

  it("turns stored values into labels", () => {
    expect(["TODO", "IN_PROGRESS", "OWNER"].map(humanise)).toEqual([
      "To do",
      "In progress",
      "Owner",
    ]);
  });

  it("describes due dates", () => {
    expect(dueLabel("2026-12-03", "2026-12-03")).toBe("Due today");
    expect(dueLabel("2026-12-04", "2026-12-03")).toBe("1 day left");
    expect(dueLabel("2026-12-01", "2026-12-03")).toBe("2 days overdue");
  });
});

describe("project rules", () => {
  it("limits what each role may do", () => {
    expect(can("REVIEWER", "note.write")).toBe(false);
    expect(can("GUIDE", "project.status")).toBe(true);
    expect(can("GUIDE", "project.update")).toBe(false);
    expect(can("LEADER", "project.delete")).toBe(false);
  });

  it("stops leaders reaching above themselves", () => {
    expect(canRemove("LEADER", "OWNER")).toBe(false);
    expect(canRemove("LEADER", "GUIDE")).toBe(false);
    expect(assignableRoles("LEADER", "MEMBER")).not.toContain("OWNER");
    expect(assignableRoles("LEADER", "LEADER")).toEqual([]);
    expect(invitableRoles("OWNER")).not.toContain("OWNER");
    expect(invitableRoles("MEMBER")).toEqual([]);
  });

  it("validates dates and links, and removes repeated technologies", () => {
    const input = {
      title: "Smart attendance",
      summary: "",
      problem: "",
      startDate: "2026-12-10",
      dueDate: "2026-12-01",
      repositoryUrl: "",
      technologies: "React, react ,  Node   JS",
    };
    expect(projectSchema.safeParse(input).success).toBe(false);
    const valid = projectSchema.parse({ ...input, dueDate: "2027-03-01" });
    expect(toProjectData(valid).technologies).toEqual(["react", "Node JS"]);
    for (const repositoryUrl of ["javascript:alert(1)", "http://example.com"]) {
      expect(projectSchema.safeParse({ ...input, dueDate: "", repositoryUrl }).success).toBe(false);
    }
  });
});

describe("task rules", () => {
  it("ranks a card between its neighbours, comparing by character code", () => {
    const items = [
      { id: "b", rank: "a1" },
      { id: "a", rank: "a0" },
    ];
    const middle = rankBefore(items, "b");
    const start = rankBefore(items, "a");
    const end = rankBefore(items, null);
    const order = [
      ...items,
      { id: "m", rank: middle },
      { id: "s", rank: start },
      { id: "e", rank: end },
    ]
      .sort(byRank)
      .map((item) => item.id);
    expect(order).toEqual(["s", "a", "m", "b", "e"]);
    // "Zz" sorts before "a0" by code point, unlike in many database collations.
    expect(
      [
        { id: "1", rank: "a0" },
        { id: "2", rank: "Zz" },
      ].sort(byRank)[0]!.id,
    ).toBe("2");
  });

  it("works out where a dragged card lands", () => {
    const cards = [
      { id: "1", status: "TODO" },
      { id: "2", status: "TODO" },
      { id: "3", status: "TODO" },
      { id: "4", status: "DONE" },
    ];
    expect(planMove(cards, "1", "2")).toEqual({ status: "TODO", beforeId: "3" });
    expect(planMove(cards, "3", "1")).toEqual({ status: "TODO", beforeId: "1" });
    expect(planMove(cards, "1", "4")).toEqual({ status: "DONE", beforeId: "4" });
    expect(planMove(cards, "1", "IN_REVIEW")).toEqual({ status: "IN_REVIEW", beforeId: null });
    expect(planMove(cards, "1", "1")).toBeNull();
  });

  it("schedules repeats after the completion time and clamps month ends", () => {
    const due = new Date("2027-01-31T10:00:00Z");
    expect(nextOccurrence(due, "MONTHLY", due).toISOString()).toBe("2027-02-28T10:00:00.000Z");
    const late = new Date("2027-02-20T00:00:00Z");
    expect(nextOccurrence(due, "WEEKLY", late).toISOString()).toBe("2027-02-21T10:00:00.000Z");
  });

  it("finds whole-name mentions only", () => {
    const members = [
      { id: "1", name: "Ravi" },
      { id: "2", name: "Ravi Kumar" },
      { id: "3", name: "A.B" },
    ];
    expect(findMentions("ping @ravi kumar please", members)).toEqual(["2"]);
    expect(findMentions("@Ravi, and mail x@Ravi.com @Ravindra @AxB", members)).toEqual(["1"]);
  });

  it("turns a calendar day into an instant in the viewer's zone", () => {
    expect(zonedTime("2027-03-10", "23:59:59", "Asia/Kolkata").toISOString()).toBe(
      "2027-03-10T18:29:59.000Z",
    );
    expect(zonedTime("2027-03-14", "23:59:59", "America/New_York").toISOString()).toBe(
      "2027-03-15T03:59:59.000Z",
    );
  });

  it("requires a due date for repeating tasks", () => {
    const task = {
      title: "Standup",
      description: "",
      status: "TODO",
      priority: "NONE",
      startDate: "",
      dueDate: "",
      recurrence: "WEEKLY",
      milestoneId: "",
      assigneeIds: [],
    };
    expect(taskSchema.safeParse(task).success).toBe(false);
  });
});
