import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import { MAIL_OUTBOX } from "../../playwright.config";
import { expect, expectAccessible, test } from "../support/browser";
import { waitForMailLink } from "../support/mail";
import { testDatabaseUrl } from "../support/test-database";

const PASSWORD = "correct-horse-battery";

test("the dashboard goes from empty to showing a project", async ({ page }) => {
  const email = `e2e-dash-${randomUUID()}@example.test`;
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill("Asha Raman");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.goto(await waitForMailLink(MAIL_OUTBOX, email, /Verify/));
  await page.getByRole("link", { name: "Continue to sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  // While a page streams in, React can briefly hold a hidden second copy outside <main>.
  const emptyProject = "You are not part of a project yet.";
  await expect(page.getByRole("main").getByText(emptyProject)).toBeVisible();
  await expect(page.getByText(emptyProject)).toHaveCount(1);
  await expectAccessible(page);

  execFileSync("npx", ["tsx", "scripts/seed-demo.ts", email], {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl(), NODE_ENV: "test" },
  });
  await page.reload();

  await expect(page.getByRole("heading", { name: "Smart Attendance (demo)" })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Project progress" })).toHaveAttribute(
    "aria-valuenow",
    "56",
  );
  const tasks = page.getByRole("region", { name: "My tasks" });
  await expect(tasks.getByText("Review the ER diagram")).toBeVisible();
  await expect(page.getByRole("region", { name: "Team" }).getByText("Demo Guide")).toBeVisible();
  const status = page.getByRole("region", { name: "Tasks by status" });
  await expect(status.locator("path.recharts-rectangle").first()).toBeVisible();
  await status.getByText("View as table").click();
  await expect(status.getByRole("row", { name: "Done 5" })).toBeVisible();
  await expectAccessible(page);

  await page.setViewportSize({ width: 360, height: 740 });
  // Charts resize on the next frame, so wait for the layout to settle.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);
});
