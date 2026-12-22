import { expect, test } from "@playwright/test";
import { autoRespond, openActivity, seedSession } from "./helpers";

test("plays from introduction to saved result, which survives a reload", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await openActivity(page);
  await autoRespond(page, 200);

  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Practice done" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Start the run" }).click();
  await expect(page.getByText("Saved on this device.")).toBeVisible({ timeout: 60_000 });

  await expect(page.getByText("Median of 10")).toBeVisible();
  const stored = await page.evaluate(
    () =>
      new Promise<{ measure: number; input: string; result: { times: number[]; falseStarts: number } }[]>((resolve) => {
        const open = indexedDB.open("modulo");
        open.onsuccess = () => {
          const all = open.result.transaction("sessions").objectStore("sessions").getAll();
          all.onsuccess = () => resolve(all.result);
        };
      }),
  );
  // Practice isn't saved, so there is exactly one.
  expect(stored).toHaveLength(1);
  expect(stored[0]!.input).toBe(isMobile ? "touch" : "keyboard");
  expect(stored[0]!.result).toMatchObject({ falseStarts: 0 });
  expect(stored[0]!.result.times).toHaveLength(10);
  // 200 ms was scripted. The extra is at most a frame or two plus timer slack.
  expect(stored[0]!.measure).toBeGreaterThanOrEqual(199);
  expect(stored[0]!.measure).toBeLessThan(260);

  await page.goto("/");
  await expect(page.getByText(`Last ${Math.round(stored[0]!.measure)} ms`)).toBeVisible();
  await page.reload();
  await expect(page.getByText(`Last ${Math.round(stored[0]!.measure)} ms`)).toBeVisible();
});

test("Start on the home page goes straight to a run once the activity is familiar", async ({ page }) => {
  await openActivity(page);
  await seedSession(page, 280, "keyboard");
  await page.goto("/");
  await page.getByRole("link", { name: "Start Simple reaction time" }).click();
  await expect(page.getByTestId("countdown")).toBeVisible();
});

test("an early response is reported and doesn't end the trial", async ({ page, isMobile }) => {
  await openActivity(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByTestId("countdown")).toBeHidden({ timeout: 10_000 });
  if (isMobile) await page.touchscreen.tap(190, 700);
  else await page.keyboard.press("Space");
  await expect(page.getByText("Too early")).toBeVisible();
  await expect(page.getByText("0 of 3")).toBeVisible();
});

test("pause, resume and quit", async ({ page }) => {
  await openActivity(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByTestId("countdown")).toBeHidden({ timeout: 10_000 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Resume" })).toBeFocused();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByTestId("countdown")).toBeVisible();
  await expect(page.getByTestId("countdown")).toBeHidden({ timeout: 10_000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Quit" }).click();
  await expect(page.getByRole("heading", { name: "Simple reaction time" })).toBeFocused();
});

test("hiding the tab stops the run and saves nothing", async ({ page }) => {
  await openActivity(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByTestId("countdown")).toBeHidden({ timeout: 10_000 });
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("heading", { name: "Run stopped" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Activities" })).toBeVisible();
  await expect(page.getByText(/^Last \d/)).toHaveCount(0);
});

test("What this trains opens from the introduction", async ({ page }) => {
  await openActivity(page);
  await page.getByRole("button", { name: "What this trains" }).click();
  const dialog = page.getByRole("dialog", { name: "What this trains" });
  await expect(dialog.getByRole("link", { name: "Practice effect", exact: true })).toBeVisible();
  await expect(dialog.getByRole("link", { name: /Factors influencing/ })).toHaveAttribute(
    "href",
    "https://doi.org/10.3389/fnhum.2015.00131",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
