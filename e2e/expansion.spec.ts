import { expect, test, type Page } from "@playwright/test";
import { fastClock, openActivity, storedSessions } from "./helpers";

const start = (page: Page) => page.getByRole("button", { name: "Start", exact: true }).click();
const settings = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

async function toRun(page: Page) {
  await expect(page.getByRole("heading", { name: "Practice done" })).toBeVisible();
  await page.getByRole("button", { name: "Start the run" }).click();
}
async function saved(page: Page, id: string) {
  await page.clock.runFor(1000);
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  const sessions = await storedSessions(page);
  expect(sessions).toHaveLength(1);
  expect(sessions[0].activity).toBe(id);
  return sessions[0];
}

/** Defines `press` in the page: a tap on the control, or its key. */
async function withPress(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { press: unknown }).press = (button: Element | undefined, code: string) => {
      if (matchMedia("(pointer: coarse)").matches) {
        button!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" }));
      } else window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true, cancelable: true }));
    };
  });
}

test("quick glance gets shorter with right answers and reports what was really shown", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await fastClock(page);
  await openActivity(page, "quick-glance");
  await withPress(page);
  await page.evaluate(() => {
    const press = (window as unknown as { press: (b: Element | undefined, code: string) => void }).press;
    setInterval(() => {
      const stage = document.querySelector<HTMLElement>('[data-testid="glance"]');
      if (!stage) return;
      const [centre, place] = stage.dataset.answer!.split(" ");
      const buttons = [...stage.querySelectorAll("button")];
      if (stage.dataset.phase === "centre") press(buttons.find((b) => b.textContent!.toLowerCase().includes(centre!)), centre === "square" ? "KeyF" : "KeyJ");
      if (stage.dataset.phase === "place") press(buttons.find((b) => b.textContent === place), `Digit${place}`);
    }, 200);
  });
  await start(page);
  await page.clock.runFor(35_000);
  await toRun(page);
  await page.clock.runFor(100_000);
  await expect(page.getByText("Time you needed to see both")).toBeVisible();
  const session = await saved(page, "quick-glance");
  expect(session.input).toBe(isMobile ? "touch" : "keyboard");
  expect(session.result).toMatchObject({ centreRight: 24, placeRight: 24, total: 24 });
  expect(session.measure).toBeGreaterThan(10);
  expect(session.measure).toBeLessThan(90);
});

test("number series explains the rule after a miss and climbs with right answers", async ({ page }) => {
  test.setTimeout(90_000);
  await fastClock(page);
  await openActivity(page, "number-series");
  await withPress(page);
  await start(page);
  await page.clock.runFor(4000);
  await page.getByRole("button", { name: /I don’t know/ }).click();
  await expect(page.getByText(/It was \d+\. Add \d each time\./)).toBeVisible();
  await page.evaluate(() => {
    const press = (window as unknown as { press: (b: Element | undefined, code: string) => void }).press;
    setInterval(() => {
      const stage = document.querySelector<HTMLElement>('[data-testid="series"]');
      if (!stage) return;
      const find = (text: string) => [...stage.querySelectorAll("button")].find((b) => b.textContent!.startsWith(text));
      if (stage.dataset.phase === "asking") for (const d of stage.dataset.answer!) press(find(d), `Digit${d}`);
      press(find(stage.dataset.phase === "asking" ? "Enter" : "Next"), "Enter");
    }, 1000);
  });
  await page.clock.runFor(4000);
  await toRun(page);
  await page.clock.runFor(20_000);
  await expect(page.getByText("Level, 1 to 10")).toBeVisible();
  expect((await saved(page, "number-series")).result).toMatchObject({ level: 5, correct: 12, total: 12 });
});

async function study(page: Page, count: number) {
  const pairs: Record<string, string> = {};
  for (let i = 0; i < count; i += 1) {
    pairs[await page.getByTestId("cue").innerText()] = await page.getByTestId("word").innerText();
    await page.clock.runFor(5050);
  }
  expect(Object.keys(pairs)).toHaveLength(count);
  return pairs;
}
async function recall(page: Page, pairs: Record<string, string>) {
  await page.getByLabel("The second word").fill(pairs[await page.getByTestId("cue").innerText()]!);
  await page.getByRole("button", { name: "Check" }).click();
}

test("word pairs are studied, recalled and asked for again another day", async ({ page }) => {
  test.setTimeout(90_000);
  await fastClock(page);
  await openActivity(page, "word-pairs");
  await start(page);
  await page.clock.runFor(3100);
  const practice = await study(page, 2);
  await recall(page, practice);
  await recall(page, practice);
  await toRun(page);
  await page.clock.runFor(3100);
  const pairs = await study(page, 8);
  await expect(page.getByLabel("The second word")).toBeFocused();
  await page.getByRole("button", { name: "I don’t know" }).click();
  await expect(page.getByText(/^It was/)).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  for (let i = 0; i < 8; i += 1) await recall(page, pairs);
  await expect(page.getByText("8 of 8", { exact: true })).toBeVisible();
  expect((await saved(page, "word-pairs")).measure).toBe(7);

  await page.clock.setSystemTime(Date.now() + 86_400_000);
  await openActivity(page, "word-pairs");
  await expect(page.getByText("First, recall the 8 pairs from last time.")).toBeVisible();
  await start(page);
  await page.clock.runFor(3100);
  await expect(page.getByText("From last time")).toBeVisible();
  for (let i = 0; i < 8; i += 1) await recall(page, pairs);
  await expect(page.getByText("Learn this pair")).toBeVisible();
});

test("with Don't track on, a run shows its results and stores nothing", async ({ page }) => {
  test.setTimeout(60_000);
  await fastClock(page);
  await page.goto("/settings", { waitUntil: "networkidle" });
  await page.getByRole("group", { name: "Don’t track" }).getByText("On", { exact: true }).click();
  await openActivity(page, "breathing");
  await expect(page.getByText("Don’t track is on, so nothing will be saved.")).toBeVisible();
  const before = await settings(page);
  await page.getByText("Adjust", { exact: true }).click();
  await page.getByText("1", { exact: true }).click();
  await start(page);
  await page.clock.runFor(70_000);
  await expect(page.getByText("Don’t track is on, so this wasn’t saved.")).toBeVisible();
  expect(await storedSessions(page)).toHaveLength(0);
  expect(await settings(page)).toBe(before);
  await page.goto("/progress");
  await expect(page.getByText("Your results will appear here")).toBeVisible();
});

test("the daily session leaves out what is unticked in Settings", async ({ page }) => {
  await page.goto("/settings", { waitUntil: "networkidle" });
  const list = page.getByRole("group", { name: "In the daily session" });
  const keep = ["Stroop", "Visual search", "Keep Writing"];
  for (const box of await list.getByRole("checkbox").all()) {
    const name = await box.evaluate((el) => el.closest("label")!.textContent!);
    if (!keep.includes(name)) await box.uncheck();
  }
  await page.evaluate(() => localStorage.setItem("modulo.returning", "1"));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Today" }).getByRole("listitem")).toHaveCount(3);
  for (const name of keep) await expect(page.getByRole("region", { name: "Today" }).getByRole("link", { name })).toBeVisible();
});
