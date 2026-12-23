import { expect, test, type Page } from "@playwright/test";
import { fastClock, openActivity, storedSessions } from "./helpers";

/** Gives the right answer to every trial, `delay` ms after it appears. */
async function answerAll(page: Page, delay: number) {
  await page.evaluate((ms) => {
    let shown = "";
    const answer = (action: string) => {
      const stage = document.querySelector('[data-testid="stage"]')!;
      if (stage.getAttribute("data-phase") !== "open") return;
      const keys: Record<string, string> = JSON.parse(document.body.dataset.keys!);
      if (matchMedia("(pointer: coarse)").matches) {
        const order = Object.keys(keys).filter((k) => k in keys);
        const buttons = [...stage.querySelectorAll("button")];
        const offset = buttons.length === 2 && order.length === 4 ? 1 : 0;
        buttons[order.indexOf(action) - offset]!.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" }),
        );
      } else window.dispatchEvent(new KeyboardEvent("keydown", { code: keys[action], bubbles: true, cancelable: true }));
    };
    new MutationObserver(() => {
      const action = document.querySelector("[data-answer]")?.getAttribute("data-answer") ?? "";
      if (action === shown) return;
      shown = action;
      if (action && action !== "none") setTimeout(() => answer(action), ms);
    }).observe(document.body, { subtree: true, childList: true, attributeFilter: ["data-answer"] });
  }, delay);
}

const cases = [
  { id: "choice-reaction", keys: { 1: "KeyD", 2: "KeyF", 3: "KeyJ", 4: "KeyK" }, practice: 30, run: 60, sees: "24 of 24" },
  { id: "go-no-go", keys: { go: "Space" }, practice: 30, run: 100, sees: "0 of 40" },
  { id: "stroop", keys: { first: "KeyD", second: "KeyF", third: "KeyJ", fourth: "KeyK" }, practice: 30, run: 75, sees: "24 of 24" },
  { id: "flanker", keys: { left: "ArrowLeft", right: "ArrowRight" }, practice: 30, run: 75, sees: "24 of 24" },
  { id: "task-switching", keys: { left: "KeyF", right: "KeyJ" }, practice: 30, run: 90, sees: "24 of 24" },
  { id: "mental-rotation", keys: { same: "KeyF", mirrored: "KeyJ" }, practice: 30, run: 75, sees: "40 of 40" },
  { id: "visual-search", keys: { there: "KeyF", absent: "KeyJ" }, practice: 30, run: 90, sees: "48 of 48" },
];

for (const { id, keys, practice, run, sees } of cases) {
  test(`${id} plays from introduction to saved results`, async ({ page, isMobile }) => {
    test.setTimeout(90_000);
    await fastClock(page);
    await openActivity(page, id);
    await page.evaluate((k) => (document.body.dataset.keys = JSON.stringify(k)), keys);
    await answerAll(page, 400);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.clock.runFor(practice * 1000);
    await expect(page.getByRole("heading", { name: "Practice done" })).toBeVisible();
    await page.getByRole("button", { name: "Start the run" }).click();
    await page.clock.runFor(run * 1000);
    await expect(page.getByText(sees).first()).toBeVisible();
    await page.clock.runFor(1000);
    await expect(page.getByText("Saved on this device.")).toBeVisible();
    const sessions = await storedSessions(page);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ activity: id, input: isMobile ? "touch" : "keyboard", result: { early: 0 } });
    expect(Number.isFinite(sessions[0].measure)).toBe(true);
  });
}

test("Stroop's other palette can be chosen where it is needed", async ({ page }) => {
  await openActivity(page, "stroop");
  await page.getByText("Adjust", { exact: true }).click();
  await page.getByText("Blue, orange, yellow, white").click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByTestId("word")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: /White/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Red/ })).toHaveCount(0);
});

test("a run nobody answers is paused", async ({ page }) => {
  await fastClock(page);
  await openActivity(page, "flanker");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(20_000);
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
});

for (const id of ["digit-span", "block-span"]) {
  test(`${id} grows with right answers and saves the longest`, async ({ page, isMobile }) => {
    test.setTimeout(120_000);
    await fastClock(page);
    await openActivity(page, id);
    await page.evaluate((blocks) => {
      let sequence: string[] = [];
      let last = "";
      new MutationObserver(() => {
        const phase = document.querySelector('[data-testid="span"]')?.getAttribute("data-phase");
        const cells = [...document.querySelectorAll('[data-testid="cell"]')];
        const item = blocks
          ? String(cells.findIndex((c) => c.hasAttribute("data-lit"))).replace("-1", "")
          : (document.querySelector('[data-testid="digit"]')?.textContent ?? "");
        if (phase === "lead") sequence = [];
        if (phase === "show" && item !== last && item) sequence.push(item);
        last = item;
        if (phase !== "recall" || sequence.length === 0) return;
        const answer = sequence;
        sequence = [];
        const touch = matchMedia("(pointer: coarse)").matches;
        answer.forEach((s, i) =>
          setTimeout(() => {
            const n = blocks ? Number(s) + 1 : Number(s);
            if (!touch) window.dispatchEvent(new KeyboardEvent("keydown", { code: `Digit${n}`, bubbles: true, cancelable: true }));
            else {
              const target = blocks ? cells[Number(s)]! : [...document.querySelectorAll("button")].find((b) => b.textContent === s)!;
              target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" }));
            }
          }, 50 * i + 50),
        );
      }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    }, id === "block-span");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.clock.runFor(18_000);
    await expect(page.getByRole("heading", { name: "Practice done" })).toBeVisible();
    await page.getByRole("button", { name: "Start the run" }).click();
    // Lengths 4 to 13 at a second each, with a lead and feedback.
    await page.clock.runFor(120_000);
    await expect(page.getByText("10 of 10")).toBeVisible();
    await page.clock.runFor(1000);
    await expect(page.getByText("Saved on this device.")).toBeVisible();
    const [session] = await storedSessions(page);
    expect(session).toMatchObject({ measure: 13, input: isMobile ? "touch" : "keyboard" });
  });
}
