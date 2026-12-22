import { expect, test, type Page } from "@playwright/test";
import { fastClock, openActivity, storedSessions } from "./helpers";

const start = (page: Page) => page.getByRole("button", { name: "Start", exact: true }).click();

async function toRun(page: Page) {
  await expect(page.getByRole("heading", { name: "Practice done" })).toBeVisible();
  await page.getByRole("button", { name: "Start the run" }).click();
}

async function saved(page: Page, id: string, isMobile: boolean) {
  await page.clock.runFor(1000);
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  const [session, ...others] = await storedSessions(page);
  expect(others).toHaveLength(0);
  expect(session).toMatchObject({ activity: id, input: isMobile ? "touch" : "keyboard" });
  return session;
}

test("arithmetic gets harder with right answers and ends on time", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await fastClock(page);
  await openActivity(page, "arithmetic");
  await page.evaluate(() => {
    const press = (what: string, code: string) => {
      if (matchMedia("(pointer: coarse)").matches) {
        [...document.querySelectorAll("button")]
          .find((b) => b.textContent === what)!
          .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" }));
      } else window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true, cancelable: true }));
    };
    setInterval(() => {
      const stage = document.querySelector<HTMLElement>('[data-testid="arithmetic"]');
      if (stage?.dataset.phase !== "asking") return;
      const [a, operation, b] = stage.dataset.problem!.split(" ");
      const answer = operation === "add" ? Number(a) + Number(b) : Number(a) - Number(b);
      for (const d of String(answer)) press(d, `Digit${d}`);
      press("Enter", "Enter");
    }, 1500);
  });
  await start(page);
  await page.clock.runFor(26_000);
  await toRun(page);
  await page.clock.runFor(125_000);
  await expect(page.getByText("Level, 1 to 12")).toBeVisible();
  const session = await saved(page, "arithmetic", isMobile);
  expect(session.measure).toBe(12);
  expect(session.result.correct).toBe(session.result.total);
});

test("arithmetic shows the right answer after a wrong one", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await fastClock(page);
  await openActivity(page, "arithmetic");
  await start(page);
  await page.clock.runFor(4000);
  await page.keyboard.type("9990");
  await page.keyboard.press("Backspace");
  await expect(page.getByLabel("Your answer")).toHaveText("999");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/^It was \d+$/)).toBeVisible();
});

test("a Schulte grid is solved in order, and a wrong choice is counted", async ({ page, isMobile }) => {
  await fastClock(page);
  await openActivity(page, "schulte");
  const solve = async (size: number, mistake: boolean) => {
    await page.clock.runFor(4000);
    const cells = page.getByRole("group", { name: "Numbers in random order" }).getByRole("button");
    await expect(cells).toHaveCount(size * size);
    const numbers = (await cells.allTextContents()).map(Number);
    let at = 0;
    const choose = async (n: number) => {
      const to = numbers.indexOf(n);
      if (isMobile) return cells.nth(to).tap();
      for (; at % size !== to % size; at = Math.floor(at / size) * size + ((at + 1) % size)) await page.keyboard.press("ArrowRight");
      for (; at !== to; at = (at + size) % (size * size)) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
    };
    // The first arrow only shows where the keyboard is.
    if (!isMobile) await page.keyboard.press("ArrowRight");
    if (mistake) await choose(5);
    for (let n = 1; n <= size * size; n += 1) {
      await page.clock.runFor(100);
      await choose(n);
    }
  };
  await start(page);
  await solve(3, false);
  await toRun(page);
  await solve(5, true);
  await expect(page.getByText("Time for 5 by 5")).toBeVisible();
  const session = await saved(page, "schulte", isMobile);
  expect(session.result.mistakes).toBe(1);
  expect(session.measure).toBeGreaterThan(2.4);
});

test("lifting the finger after the last tap doesn't press a button on the next screen", async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile || browserName !== "chromium", "holding a finger down needs Chromium's tools");
  await openActivity(page, "schulte");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const cells = page.getByRole("group", { name: "Numbers in random order" }).getByRole("button");
  await expect(cells).toHaveCount(9, { timeout: 10_000 });
  const numbers = (await cells.allTextContents()).map(Number);
  const at = async (n: number) => {
    const box = (await cells.nth(numbers.indexOf(n)).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  for (let n = 1; n < 9; n += 1) {
    const { x, y } = await at(n);
    await page.touchscreen.tap(x, y);
  }
  const point = await at(9);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  const next = page.getByRole("button", { name: "Start the run" });
  await expect(next).toBeVisible();
  // The worst case: the button is exactly under the finger.
  await next.evaluate((button, { x, y }) => {
    button.style.cssText = `position:fixed;left:${x - 60}px;top:${y - 30}px;width:120px;height:60px`;
  }, point);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(700);
  await expect(next).toBeVisible();
  // A press of its own still works.
  await next.tap();
  await expect(next).toBeHidden();
});

test("object tracking plays through and saves the most dots", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await fastClock(page);
  await openActivity(page, "object-tracking");
  await page.evaluate(() => {
    // Which dots were marked isn't in the page, so this picks blindly.
    setInterval(() => {
      const stage = document.querySelector<HTMLElement>('[data-testid="tracking"]');
      if (stage?.dataset.phase !== "pick") return;
      for (let d = 1; d <= 3; d += 1) {
        window.dispatchEvent(new KeyboardEvent("keydown", { code: `Digit${d}`, bubbles: true, cancelable: true }));
      }
    }, 700);
  });
  await start(page);
  await page.clock.runFor(26_000);
  await toRun(page);
  await page.clock.runFor(100_000);
  await expect(page.getByText("Most followed without losing one")).toBeVisible();
  const session = await saved(page, "object-tracking", false);
  expect(session.result.trials).toHaveLength(8);
  expect(isMobile || session.input === "keyboard").toBe(true);
});

test("tapping a dot picks it", async ({ page, isMobile }) => {
  await fastClock(page);
  await openActivity(page, "object-tracking");
  await start(page);
  await page.clock.runFor(12_000);
  await expect(page.getByText("Pick 2 more")).toBeVisible();
  const box = (await page.getByRole("img", { name: "Ten moving dots" }).boundingBox())!;
  // Somewhere on this grid of taps there is a dot.
  for (let i = 0; i < 400 && (await page.getByText("Pick 2 more").isVisible()); i += 1) {
    const [x, y] = [box.x + ((i % 9) + 0.5) * (box.width / 9), box.y + (Math.floor(i / 9) + 0.5) * (box.height / 9)];
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  await expect(page.getByText("Pick 1 more")).toBeVisible();
});

test("the breathing pacer keeps its pattern and ends after a full breath", async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await openActivity(page, "breathing");
  await page.getByText("Box, 4 s each").click();
  await page.getByText("1", { exact: true }).click();
  await start(page);
  const words = page.getByRole("status");
  for (const word of ["Breathe in", "Hold", "Breathe out", "Hold", "Breathe in"]) {
    await page.clock.runFor(word === "Breathe in" ? 1000 : 4000);
    await expect(words.filter({ hasText: word })).toBeVisible();
    if (word === "Hold") continue;
  }
  await page.clock.runFor(64_000);
  await expect(page.getByText("1:04")).toBeVisible();
  const [session] = await storedSessions(page);
  expect(session).toMatchObject({ activity: "breathing", result: { breaths: 4 } });
});

test("a custom breathing pattern can be set and is remembered", async ({ page }) => {
  await openActivity(page, "breathing");
  await page.getByText("Your own").click();
  const out = page.getByLabel("Breathe out, seconds");
  await out.fill("7.5");
  await out.blur();
  await page.reload();
  await expect(page.getByLabel("Breathe out, seconds")).toHaveValue("7.5");
});
