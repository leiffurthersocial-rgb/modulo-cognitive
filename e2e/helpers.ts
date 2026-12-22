import { expect, type Page } from "@playwright/test";

/**
 * Answers every trial from inside the page, `delay` ms after the square fills.
 * Going through Playwright for each response would add its own latency.
 */
export async function autoRespond(page: Page, delay: number) {
  await page.evaluate((ms) => {
    const answer = () => {
      const touch = matchMedia("(pointer: coarse)").matches;
      if (touch) {
        document
          .querySelector('[data-testid="stage"]')!
          .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" }));
      } else {
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", key: " ", bubbles: true, cancelable: true }));
      }
    };
    new MutationObserver((changes) => {
      for (const change of changes) {
        if ((change.target as Element).hasAttribute("data-lit")) setTimeout(answer, ms);
      }
    }).observe(document.body, { subtree: true, attributeFilter: ["data-lit"] });
  }, delay);
}

export async function seedSession(page: Page, measure: number, input: string) {
  await page.evaluate(
    ([value, source]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("modulo");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("sessions", "readwrite");
          tx.objectStore("sessions").add({
            id: crypto.randomUUID(),
            version: 1,
            activity: "simple-reaction",
            startedAt: Date.now() - 86_400_000,
            durationMs: 45_000,
            input: source,
            config: { trials: 10 },
            measure: value,
            result: {},
          });
          tx.oncomplete = () => {
            open.result.close();
            localStorage.setItem("modulo.returning", "1");
            resolve();
          };
        };
      }),
    [measure, input] as const,
  );
}

/** Every saved session, straight from the database. */
export async function storedSessions(page: Page) {
  return page.evaluate(
    () =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      new Promise<any[]>((resolve) => {
        const open = indexedDB.open("modulo");
        open.onsuccess = () => {
          const all = open.result.transaction("sessions").objectStore("sessions").getAll();
          all.onsuccess = () => {
            open.result.close();
            resolve(all.result);
          };
        };
      }),
  );
}

export async function openActivity(page: Page, id = "simple-reaction") {
  await page.goto(`/activities/${id}`);
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
}

/**
 * Lets a whole run pass in seconds. The page's clock is Playwright's, so input
 * events must take their time from it too.
 */
export async function fastClock(page: Page) {
  await page.clock.install();
  await page.addInitScript(() => {
    Object.defineProperty(Event.prototype, "timeStamp", { get: () => performance.now() });
  });
}
