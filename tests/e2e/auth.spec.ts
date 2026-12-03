import type { Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { MAIL_OUTBOX } from "../../playwright.config";
import { expect, expectAccessible, test } from "../support/browser";
import { waitForMailLink } from "../support/mail";
import { totp } from "../support/totp";

const PASSWORD = "correct-horse-battery";

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/settings/profile");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fsettings%2Fprofile/);
});

test("a forged session cookie does not grant access", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "sph.session_token", value: "forged.value", url: baseURL! }]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("public auth pages are accessible and send security headers", async ({ page }) => {
  for (const path of ["/sign-in", "/sign-up", "/forgot-password", "/verify-email"]) {
    const response = await page.goto(path);
    expect(response!.headers()["content-security-policy"]).toContain("nonce-");
    expect(response!.headers()["x-frame-options"]).toBe("DENY");
    await expectAccessible(page);
  }
});

test("sign up, verify, secure the account, sign in with 2FA, reset password", async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.test`;

  await page.goto("/sign-up");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your full name")).toBeVisible();
  await page.getByLabel("Full name").fill("Asha Raman");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();

  await page.goto(await waitForMailLink(MAIL_OUTBOX, email, /Verify/));
  await expect(page.getByRole("heading", { name: "Email verified" })).toBeVisible();
  await page.getByRole("link", { name: "Continue to sign in" }).click();

  await signIn(page, email, "not-the-password");
  await expect(page.getByRole("alert").filter({ hasText: "incorrect" })).toBeVisible();
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Welcome, Asha Raman" })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/settings/profile");
  await page.getByLabel("Roll number").fill("21CS001");
  await page.getByLabel("Batch year").fill("2027");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Roll number")).toHaveValue("21CS001");
  await expectAccessible(page);

  await page.goto("/settings/security");
  await page.getByRole("button", { name: "Set up two-factor authentication" }).click();
  await page.getByLabel("Confirm your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Continue" }).click();
  const secret = (await page.getByTestId("totp-secret").innerText()).trim();
  await expectAccessible(page);
  await page.getByLabel("Authentication code").fill(totp(secret));
  await page.getByRole("button", { name: "Turn on two-factor authentication" }).click();
  await expect(page.getByTestId("backup-codes").locator("li").first()).toBeVisible();
  await page.getByRole("button", { name: "I have saved them" }).click();
  await expect(page.getByText("Two-factor authentication is on.")).toBeVisible();

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("ControlOrMeta+b");
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();

  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expectAccessible(page);
  await menu.getByRole("link", { name: "Security" }).click();
  await expect(page).toHaveURL(/\/settings\/security$/);
  await expect(menu).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.goto("/settings/sessions");
  await expect(page.getByText("This device")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);

  await page.goto("/settings/profile");
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Two-factor authentication" })).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel("Authentication code").fill(totp(secret));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/settings\/profile$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/reset link is on its way/)).toBeVisible();
  await page.goto(await waitForMailLink(MAIL_OUTBOX, email, /Reset/));
  await page.getByLabel("New password", { exact: true }).fill("a-brand-new-password");
  await page.getByLabel("Confirm new password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page.getByText("Password updated.")).toBeVisible();
});

test("the sign-in form works on a small screen with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/sign-in");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
