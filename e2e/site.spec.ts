import { expect, test } from "@playwright/test";
import { activities } from "@/activities/registry";
import { openActivity, seedSession } from "./helpers";

const pages = ["/", "/activities/simple-reaction", "/progress", "/what-it-trains", "/science", "/settings"];

test("pages have their own title, no errors, no overflow and no outside requests", async ({ page, baseURL }) => {
  const problems: string[] = [];
  const titles = new Set<string>();
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith("data:")) problems.push(r.url());
  });
  for (const path of pages) {
    await page.goto(path, { waitUntil: "networkidle" });
    titles.add(await page.title());
    await expect(page.locator("h1")).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
  expect(titles.size).toBe(pages.length);
  expect(await page.context().cookies()).toEqual([]);
});

test("the design page and unknown activities are not in production", async ({ request }) => {
  expect((await request.get("/design")).status()).toBe(404);
  expect((await request.get("/activities/nothing")).status()).toBe(404);
});

test("security headers are set", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("theme is remembered and applied before the page is drawn", async ({ page }) => {
  await page.goto("/settings");
  await page.getByText("Light", { exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto("/settings");
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
});

test("a changed key is used by the activity", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: /Simple reaction time.*Change key/ }).click();
  await page.keyboard.press("Enter");
  await expect(page.getByText("That key is needed elsewhere")).toBeVisible();
  await page.keyboard.press("f");
  await expect(page.getByRole("button", { name: /Simple reaction time.*Change key/ })).toHaveText("F");
  await openActivity(page);
  await expect(page.locator("kbd")).toHaveText("F");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByTestId("countdown")).toBeHidden({ timeout: 10_000 });
  await page.keyboard.press("f");
  await expect(page.getByText("Too early")).toBeVisible();
});

test("Space can be chosen as a key without reopening the choice", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: /Simple reaction time.*Change key/ }).click();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: /Simple reaction time.*Change key/ })).toHaveText("Space");
});

test("delete everything asks first, then removes results", async ({ page }) => {
  await openActivity(page);
  await seedSession(page, 280, "keyboard");
  await page.goto("/");
  await expect(page.getByText("Last 280 ms")).toBeVisible();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByRole("button", { name: "Keep my data" })).toBeFocused();
  await page.getByRole("button", { name: "Delete everything now" }).click();
  await expect(page.getByText("Everything was deleted.")).toBeVisible();
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByText(/^Last \d/)).toHaveCount(0);
});

test("an activity's introduction doesn't move while the page loads", async ({ browser, baseURL }, info) => {
  // Only the engine and the screen matter here, so both pages share them.
  const { viewport } = info.project.use;
  const top = async (id: string, javaScriptEnabled: boolean) => {
    const context = await browser.newContext({ baseURL, viewport, javaScriptEnabled, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.goto(`/activities/${id}`);
    const start = page.getByRole("button", { name: "Start", exact: true });
    if (javaScriptEnabled) await expect(start).toBeEnabled();
    const box = await start.boundingBox();
    await context.close();
    return Math.round(box!.y);
  };
  for (const { id } of activities) expect(await top(id, true), id).toBe(await top(id, false));
});
