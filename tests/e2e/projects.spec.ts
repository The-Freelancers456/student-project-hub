import type { Browser, Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { MAIL_OUTBOX } from "../../playwright.config";
import { expect, expectAccessible, test } from "../support/browser";
import { waitForMailLink } from "../support/mail";

const PASSWORD = "correct-horse-battery";
const newEmail = (who: string) => `e2e-${who}-${randomUUID()}@example.test`;

async function register(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.goto(await waitForMailLink(MAIL_OUTBOX, email, /Verify/));
  await page.getByRole("link", { name: "Continue to sign in" }).click();
}

async function signIn(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function newPerson(browser: Browser, name: string, email: string) {
  const page = await (await browser.newContext()).newPage();
  await register(page, name, email);
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: `Welcome, ${name}` })).toBeVisible();
  return page;
}

const tab = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Project" }).getByRole("link", { name }).click();

test("create a project, plan it, and bring in a teammate", async ({ page, browser }) => {
  test.slow(); // A long journey through two accounts.
  const ownerEmail = newEmail("owner");
  const mateEmail = newEmail("mate");
  await register(page, "Asha Raman", ownerEmail);
  await signIn(page, ownerEmail);

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Projects" })
    .click();
  await page.getByRole("link", { name: "New project" }).click();
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("Use at least 3 characters")).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel("Project title").fill("Smart Attendance");
  await page.getByLabel("Submission date").fill("2027-04-30");
  await page.getByLabel("Technology stack").fill("Next.js, PostgreSQL");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Smart Attendance" })).toBeVisible();
  const projectUrl = page.url();
  await expectAccessible(page);

  await page.getByLabel("Project status").selectOption("IN_PROGRESS");
  await expect(page.getByText("Status updated.")).toBeVisible();

  await tab(page, "Timeline");
  await page.getByLabel("Milestone title").fill("First review");
  await page.getByLabel("Due date").fill("2027-01-15");
  await page.getByRole("button", { name: "Add milestone" }).click();
  await expect(page.getByRole("heading", { name: "First review" })).toBeVisible();
  await expectAccessible(page);

  await tab(page, "Notes");
  await page.getByLabel("Note title").fill("Kickoff");
  await page.getByLabel("Note", { exact: true }).fill("<script>alert(1)</script>");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByRole("main").getByText("<script>alert(1)</script>").first()).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Delete note Kickoff" }).click();
  await expectAccessible(page);
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No notes yet.")).toBeVisible();

  await tab(page, "Members");
  await page.getByLabel("Email address").fill(mateEmail);
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("Invitation sent.")).toBeVisible();
  await expectAccessible(page);
  const link = await waitForMailLink(MAIL_OUTBOX, mateEmail, /Invitation/);

  // The invitee has no account yet: the link leads to sign-in, then back after signing up.
  const mate = await newPerson(browser, "Ravi Kumar", mateEmail);
  await mate.goto(projectUrl);
  await expect(mate.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await mate.goto(link);
  await expectAccessible(mate);
  await mate.getByRole("button", { name: "Accept invitation to Smart Attendance" }).click();
  await expect(mate.getByRole("heading", { level: 1, name: "Smart Attendance" })).toBeVisible();
  await expect(mate.getByLabel("Project status")).toHaveCount(0);
  await tab(mate, "Members");
  await expect(mate.getByRole("button", { name: "Send invitation" })).toHaveCount(0);

  await page.reload();
  await page.getByRole("button", { name: "Remove Ravi Kumar" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Member removed.")).toBeVisible();
  await mate.reload();
  await expect(mate.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await tab(page, "History");
  await expect(page.getByText("changed the status to In progress")).toBeVisible();
  await expectAccessible(page);

  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["", "/members", "/timeline", "/settings"]) {
    await page.goto(`${projectUrl}${path}`);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
      .toBeLessThanOrEqual(0);
  }
  await expectAccessible(page);

  await page.getByLabel("Type the project title to confirm").fill("Smart Attendance");
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByText("No projects yet.")).toBeVisible();
  await mate.context().close();
});
