import { randomUUID } from "node:crypto";

import { MAIL_OUTBOX } from "../../playwright.config";
import { expect, expectAccessible, test } from "../support/browser";
import { waitForMailLink } from "../support/mail";

test("the landing page is accessible and describes itself to search engines", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("final-year project");
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await page.getByText("What does it cost?").click();
  await expect(page.getByText(/free and open source/)).toBeVisible();
  await expectAccessible(page);

  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(image!)).headers()["content-type"]).toBe("image/png");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /dashboard");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/privacy");

  await page.goto("/privacy");
  await expectAccessible(page);
});

test("visitors can send a message and manage a newsletter subscription", async ({ page }) => {
  const email = `visitor-${randomUUID()}@example.test`;
  await page.goto("/");

  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await page.getByLabel("Your name").fill("Asha Raman");
  await page.getByLabel("Your email").fill(email);
  await page.getByLabel("Message").fill("When will the task board be ready?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message has been received.")).toBeVisible();

  await page.getByLabel("Newsletter email").fill(email);
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByText(/confirmation link/).first()).toBeVisible();

  const link = await waitForMailLink(MAIL_OUTBOX, email, /Confirm/);
  await page.goto(link);
  await page.getByRole("button", { name: "Confirm subscription" }).click();
  await expect(page.getByText("Your subscription is confirmed.")).toBeVisible();
  await expectAccessible(page);

  await page.goto(link.replace("/confirm?", "/unsubscribe?"));
  await page.getByRole("button", { name: "Unsubscribe me" }).click();
  await expect(page.getByText("You are unsubscribed.")).toBeVisible();
});

test("the landing page fits a small screen and its menu works", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expectAccessible(page);
  await menu.getByRole("link", { name: "Pricing" }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#pricing$/);
});
