import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { openActivity, seedSession, storedSessions } from "./helpers";

/** Marks the browser as having a history, the way saving does. */
async function withHistory(page: Page) {
  await openActivity(page);
  await seedSession(page, 300, "keyboard");
  await seedSession(page, 280, "keyboard");
  await seedSession(page, 340, "touch");
}

test("a first visit has no daily session; later ones do, and nothing moves", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Today" })).toBeHidden();
  await withHistory(page);
  await page.addInitScript(() => {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.name = String(Number(window.name) + (e as unknown as { value: number }).value);
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Start today’s session" })).toBeVisible();
  const shift = await page.evaluate(() => Number(window.name));
  expect(shift).toBeLessThan(0.01);
});

test("the daily session can be walked through and every part skipped", async ({ page }) => {
  await withHistory(page);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Start today’s session" })).toBeVisible();
  const names = await page.getByRole("region", { name: "Today" }).getByRole("listitem").getByRole("link").allTextContents();
  expect(names.length).toBeGreaterThanOrEqual(3);
  await page.getByRole("link", { name: "Start today’s session" }).click();
  for (const [i, name] of names.entries()) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByText(`Today’s session, ${i + 1} of ${names.length}`)).toBeVisible();
    await page.getByRole("link", { name: i + 1 < names.length ? `Skip to ${names[i + 1]}` : "Skip and finish" }).click();
  }
  await expect(page).toHaveURL("/");
});

test("results in a daily session lead to the next activity", async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install({ time: new Date(2026, 0, 1, 12) });
  // Find a day whose session has the breathing pacer, the quickest to finish.
  await withHistory(page);
  await page.goto("/");
  for (let d = 2; d < 9 && !(await page.getByRole("region", { name: "Today" }).getByText("Breathing pacer").isVisible()); d += 1) {
    await page.clock.setSystemTime(new Date(2026, 0, d, 12));
    await page.goto("/", { waitUntil: "networkidle" });
  }
  await page.getByRole("region", { name: "Today" }).getByRole("link", { name: "Breathing pacer" }).click();
  await page.getByText("1", { exact: true }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(70_000);
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await page.getByRole("link", { name: "Finish" }).click();
  await expect(page.getByRole("region", { name: "Today" }).getByText("Done")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Continue today’s session" })).toBeVisible();
});

test("progress keeps devices apart and shows the median and range", async ({ page }) => {
  await page.goto("/progress");
  await expect(page.getByText("Your results will appear here")).toBeVisible();
  await withHistory(page);
  await page.goto("/progress");
  const section = page.getByRole("region", { name: "Simple reaction time" });
  const which = section.getByLabel("which runs to show");
  await which.selectOption("Keyboard");
  await expect(section.getByText("290 ms", { exact: true })).toBeVisible();
  await expect(section.getByText("280 to 300 ms")).toBeVisible();
  await expect(section.getByRole("img", { name: /Your last 2 runs/ })).toBeVisible();
  await which.selectOption("Touch");
  await expect(section.getByText("A chart appears after the next run.")).toBeVisible();
});

test("the command menu finds an activity by keyboard, and stays shut during a run", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("zzz");
  await expect(page.getByText("Nothing matches.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("attention");
  await expect(page.getByRole("option")).toHaveCount(4);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/activities/stroop");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeHidden();
});

test("an export can be imported after everything is deleted", async ({ page }) => {
  await withHistory(page);
  await page.goto("/settings");
  await page.getByText("Dark", { exact: true }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export to a file" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^modulo-cognitive-\d{4}-\d\d-\d\d\.json$/);
  const text = readFileSync(await file.path());
  const before = await storedSessions(page);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Delete everything now" }).click();
  await expect(page.getByText("Everything was deleted.")).toBeVisible();
  const choose = (buffer: Buffer) =>
    page.getByLabel("Import from a file").last().setInputFiles({ name: "x.json", mimeType: "application/json", buffer });
  await choose(Buffer.from("{}"));
  await expect(page.getByText("Nothing was changed.")).toBeVisible();
  expect(await storedSessions(page)).toHaveLength(0);
  await choose(text);
  await expect(page.getByText("3 results added.")).toBeVisible();
  expect(await storedSessions(page)).toEqual(before);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await choose(text);
  await expect(page.getByText("already here")).toBeVisible();
});

test.describe("offline", () => {
  test.use({ serviceWorkers: "allow" });
  test("every page and activity works without a connection after one visit", async ({ page, context, browserName }) => {
    test.skip(browserName === "webkit", "Playwright's offline switch breaks navigation in WebKit; checked by stopping the server instead");
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    for (const id of ["simple-reaction", "n-back", "object-tracking", "keep-writing"]) await openActivity(page, id);
    await page.goto("/progress");
    await expect(page.getByText("Your results will appear here")).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Activities");
  });
});
