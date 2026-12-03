import { randomUUID } from "node:crypto";

import { MAIL_OUTBOX } from "../../playwright.config";
import { expect, expectAccessible, test } from "../support/browser";
import { waitForMailLink } from "../support/mail";

const PASSWORD = "correct-horse-battery";

test("plan work on the board and in the other views", async ({ page }) => {
  test.slow();
  const email = `e2e-task-${randomUUID()}@example.test`;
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
  await expect(page.getByRole("heading", { name: "Welcome, Asha Raman" })).toBeVisible();

  await page.goto("/projects/new");
  await page.getByLabel("Project title").fill("Board Trial");
  await page.getByRole("button", { name: "Create project" }).click();
  await page
    .getByRole("navigation", { name: "Project" })
    .getByRole("link", { name: "Tasks" })
    .click();

  const today = new Date().toISOString().slice(0, 10);
  const addTask = async (title: string) => {
    await page.getByLabel("Task title").fill(title);
    await page.getByLabel("Due date").fill(today);
    await page.getByRole("checkbox", { name: "Asha Raman" }).check();
    await page.getByRole("button", { name: "Create task" }).click();
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  };
  await page.getByText("New task", { exact: true }).click();
  await addTask("Design the schema");
  await addTask("Write the report");
  await page.getByText("New task", { exact: true }).click();
  await expectAccessible(page);

  // A move shows at once, so wait until it is also saved before reloading.
  const saved = () => expect(page.getByTestId("board")).toHaveAttribute("aria-busy", "false");
  const column = (name: string) => page.getByRole("region", { name, exact: true });
  await page.getByLabel("Status of Design the schema").selectOption("IN_PROGRESS");
  await expect(
    column("In progress").getByRole("link", { name: "Design the schema" }),
  ).toBeVisible();

  // Drag with the keyboard from "To do" into the next column.
  const handle = page.getByRole("button", { name: "Drag Write the report" });
  await handle.focus();
  await page.keyboard.press("Space");
  await expect(handle).toHaveAttribute("aria-pressed", "true");
  const announcement = page.locator('[id^="DndLiveRegion"]');
  await expect(announcement).toHaveText("Over Write the report.");
  // The library measures the drop targets just after pick-up, with nothing to observe.
  await page.waitForTimeout(300);
  await page.keyboard.press("ArrowRight");
  await expect(announcement).toHaveText("Over Design the schema.");
  await page.keyboard.press("Space");
  await expect(column("In progress").getByRole("link", { name: "Write the report" })).toBeVisible();
  await expect(page.getByText("Task moved.")).toHaveCount(0);
  await saved();
  await page.reload();
  await expect(column("In progress").getByRole("link")).toHaveCount(2);

  // Drag with the pointer into "Done".
  const from = (await page.getByRole("button", { name: "Drag Write the report" }).boundingBox())!;
  const to = (await column("Done").boundingBox())!;
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 40, { steps: 12 });
  await page.mouse.up();
  await expect(column("Done").getByRole("link", { name: "Write the report" })).toBeVisible();
  await saved();
  await page.reload();
  await expect(column("Done").getByRole("link", { name: "Write the report" })).toBeVisible();

  await page.getByRole("link", { name: "Design the schema" }).click();
  await page.getByLabel("New checklist item").fill("Draw the tables");
  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByRole("checkbox", { name: "Draw the tables" }).check();
  await expect(page.getByText("Checklist updated.")).toBeVisible();
  await page.getByLabel("Comment", { exact: true }).fill("Ready for review");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByRole("main").getByText("Ready for review")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("link", { name: "All tasks" }).click();
  const views = page.getByRole("navigation", { name: "Task views" });
  for (const view of ["list", "calendar", "timeline"]) {
    await views.getByRole("link", { name: view }).click();
    await expect(page).toHaveURL(new RegExp(`view=${view}`));
    await expect(
      page.getByRole("main").getByRole("link", { name: "Design the schema" }).first(),
    ).toBeVisible();
    await expectAccessible(page);
  }

  await views.getByRole("link", { name: "list" }).click();
  await page.getByLabel("Search tasks").fill("report");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("link", { name: "Write the report" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Design the schema" })).toHaveCount(0);

  await page.setViewportSize({ width: 360, height: 740 });
  const tasksUrl = page.url().split("?")[0]!;
  for (const path of ["", "?view=calendar", "?view=timeline", "/1"]) {
    await page.goto(`${tasksUrl}${path}`);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
      .toBeLessThanOrEqual(0);
  }
  await expectAccessible(page);
});
