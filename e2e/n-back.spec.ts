import { expect, test, type Page } from "@playwright/test";
import { openActivity, storedSessions } from "./helpers";

/** Plays the position stream without mistakes by watching the squares. */
async function playPerfectly(page: Page, n: number) {
  await page.evaluate((back) => {
    const seen: number[] = [];
    let shown = -1;
    new MutationObserver(() => {
      const cells = [...document.querySelectorAll('[data-testid="cell"]')];
      const lit = cells.findIndex((c) => c.hasAttribute("data-lit"));
      if (cells.length === 0) seen.length = 0;
      if (lit === shown) return;
      shown = lit;
      if (lit < 0) return;
      seen.push(lit);
      if (seen.length > back && seen.at(-1 - back) === lit) {
        if (matchMedia("(pointer: coarse)").matches) {
          [...document.querySelectorAll("button")]
            .find((b) => b.textContent!.startsWith("Position match"))!
            .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" }));
        } else window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF", key: "f", bubbles: true, cancelable: true }));
      }
    }).observe(document.body, { subtree: true, childList: true, attributeFilter: ["data-lit"] });
  }, n);
}

test("a perfect block is scored as such and the next one is harder", async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.install();
  await openActivity(page, "n-back");
  await playPerfectly(page, 2);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(36_000);
  await expect(page.getByRole("heading", { name: "Practice done" })).toBeVisible();
  await page.getByRole("button", { name: "Start the run" }).click();
  await page.clock.runFor(72_000);
  await expect(page.getByText("Next block: 3-back. You made fewer than 3 errors.")).toBeVisible();
  await expect(page.getByRole("row", { name: "Position 6 of 6 0 0 of 16" })).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  const [session] = await storedSessions(page);
  expect(session).toMatchObject({ activity: "n-back", measure: 2, result: { nextLevel: 3 } });
  // Practice must stay out of the history.
  expect(await storedSessions(page)).toHaveLength(1);

  await page.reload();
  await expect(page.getByText(/same as 3 steps earlier/)).toBeVisible();
});

test("dual mode plays letters, shows both buttons and starts over after a pause", async ({ page }) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      document.documentElement.dataset.spoken = String(Number(document.documentElement.dataset.spoken ?? 0) + 1);
      return start.apply(this, args);
    };
  });
  await openActivity(page, "n-back");
  await page.getByText("Adjust", { exact: true }).click();
  await page.getByText("Dual", { exact: true }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByTestId("countdown")).toBeHidden({ timeout: 10_000 });
  await expect(page.locator("[data-lit]")).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("data-spoken", "1");
  await expect(page.getByRole("button", { name: /Letter match/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Position match/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/block starts again from the beginning/)).toBeVisible();
});
