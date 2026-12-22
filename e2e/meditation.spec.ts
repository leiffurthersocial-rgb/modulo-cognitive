import { expect, test } from "@playwright/test";
import { openActivity, storedSessions } from "./helpers";

test("ends within a second of the right time in a hidden tab", async ({ page }) => {
  test.setTimeout(120_000);
  await openActivity(page, "meditation");
  await page.getByText("Other", { exact: true }).click();
  await page.getByLabel("Minutes, 1 to 180").fill("1");
  await page.getByLabel("Minutes, 1 to 180").press("Enter");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  // Hidden, and with page timers dead: worse than any browser's throttling.
  // What remains is the audio clock.
  await page.evaluate(() => {
    const w = window as unknown as { endedAt?: number };
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    for (let id = 1; id < 10_000; id += 1) clearInterval(id);
    new MutationObserver(() => {
      if (document.body.textContent!.includes("Time meditated")) w.endedAt ??= Date.now();
    }).observe(document.body, { subtree: true, childList: true });
  });
  await expect(page.getByText("Time meditated")).toBeVisible({ timeout: 70_000 });
  await expect(page.getByText("1:00")).toBeVisible();
  const endedAt = await page.evaluate(() => (window as unknown as { endedAt: number }).endedAt);
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  const [session] = await storedSessions(page);
  expect(Math.abs(endedAt - session.startedAt - 60_000)).toBeLessThan(1000);
  expect(session.result).toMatchObject({ completed: true, meditatedMs: 60_000 });
});

test("catches up after a long absence, and keeps a note", async ({ page }) => {
  await page.clock.install();
  await openActivity(page, "meditation");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await page.clock.fastForward(20 * 60_000);
  await expect(page.getByText("5:00")).toBeVisible();
  await page.getByLabel("Note").fill("Restless, then not.");
  await page.getByRole("button", { name: "Save note" }).click();
  await page.clock.runFor(500);
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  expect((await storedSessions(page))[0].result.note).toBe("Restless, then not.");
  expect(await storedSessions(page)).toHaveLength(1);
});

test("ending early keeps the time that was meditated", async ({ page }) => {
  await page.clock.install();
  await openActivity(page, "meditation");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(90_000);
  await page.getByRole("button", { name: "Hide the ring" }).click();
  await page.getByRole("button", { name: "End now" }).click();
  await expect(page.getByText("You had planned 5:00.")).toBeVisible();
  await expect(page.getByText(/^1:3\d$/)).toBeVisible();
});
