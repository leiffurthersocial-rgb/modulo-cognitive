import { expect, test, type Page } from "@playwright/test";
import { openActivity, storedSessions } from "./helpers";

const SECRET = "xylophone";

async function choose(page: Page, ...labels: string[]) {
  for (const label of labels) await page.getByText(label, { exact: true }).click();
}

/** Everything the browser keeps for this site, as one string. */
async function everythingStored(page: Page) {
  const sessions = JSON.stringify(await storedSessions(page));
  const rest = await page.evaluate(async () => {
    const parts = [JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) parts.push(request.url, await (await cache.match(request))!.text());
    }
    return parts.join("\n");
  });
  return sessions + rest;
}

test("erases the text for good when typing stops", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url() + (request.postData() ?? "")));
  await openActivity(page, "keep-writing");
  await expect(page.getByText(/everything you wrote is erased/)).toBeVisible();
  await choose(page, "Adjust", "3 s");
  await page.getByRole("button", { name: "Start", exact: true }).click();

  const field = page.getByLabel("Your text");
  await expect(field).toBeFocused();
  // Nothing is at stake before the first keystroke.
  await page.waitForTimeout(3500);
  await expect(field).toBeVisible();

  await page.keyboard.type(`${SECRET} one two`, { delay: 20 });
  await page.waitForTimeout(1800);
  expect(Number(await field.evaluate((el) => el.style.opacity))).toBeLessThan(0.75);
  await page.keyboard.type(" three", { delay: 20 });
  await expect.poll(() => field.evaluate((el) => Number(el.style.opacity))).toBe(1);

  await expect(page.getByText("You stopped for too long, so the text was erased.")).toBeVisible({ timeout: 5000 });
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  expect(await page.content()).not.toContain(SECRET);
  expect(await everythingStored(page)).not.toContain(SECRET);
  expect(sent.join("\n")).not.toContain(SECRET);

  const [session] = await storedSessions(page);
  expect(Object.keys(session.result).sort()).toEqual(["reached", "words", "writingMs"]);
  expect(session.result).toMatchObject({ words: 4, reached: false });

  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(field).toHaveValue("");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field).toHaveValue("");
});

test("is safe at the goal, can be downloaded, and leaves no text in storage", async ({ page }) => {
  await openActivity(page, "keep-writing");
  await choose(page, "Words", "150", "Adjust", "3 s");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const field = page.getByLabel("Your text");
  await page.keyboard.type(`${SECRET} `.repeat(150));
  await expect(page.getByTestId("progress")).toContainText("Your text is safe");
  await page.waitForTimeout(3500);
  await expect(field).toHaveValue(new RegExp(SECRET));
  await expect(page.getByRole("button", { name: "Finish without keeping the text" })).toBeVisible();

  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download .md" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe("keep-writing.md");

  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await expect(page.getByText("Goal reached.", { exact: true })).toBeVisible();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  expect(await page.content()).not.toContain(SECRET);
  expect(await everythingStored(page)).not.toContain(SECRET);
  expect((await storedSessions(page))[0].result).toMatchObject({ words: 150, reached: true });
});

test("a held key, modifiers and pasting don't keep the text alive", async ({ page }) => {
  await openActivity(page, "keep-writing");
  await choose(page, "Adjust", "3 s");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const field = page.getByLabel("Your text");
  await page.keyboard.type("a");
  await page.keyboard.down("b");
  for (let i = 0; i < 5; i += 1) await page.keyboard.down("b");
  await expect(field).toHaveValue("ab");
  await page.keyboard.up("b");
  const pasteAllowed = await field.evaluate((el) =>
    el.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertFromPaste", cancelable: true, bubbles: true })),
  );
  expect(pasteAllowed).toBe(false);
  await page.keyboard.down("Shift");
  await expect(page.getByText("You stopped for too long, so the text was erased.")).toBeVisible({ timeout: 4500 });
});

test("gentle mode locks the text instead of erasing it", async ({ page }) => {
  await openActivity(page, "keep-writing");
  await choose(page, "Adjust", "3 s", "Lock it for 60 seconds");
  await expect(page.getByText(/Nothing is lost/)).toBeVisible();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.keyboard.type("still here");
  await expect(page.getByText(/^Locked\. Opens in \d+ s\.$/)).toBeVisible({ timeout: 5000 });
  await page.keyboard.type("x");
  await expect(page.getByLabel("Your text")).toHaveValue("still here");
  await page.getByRole("button", { name: "Quit and erase" }).click();
  await expect(page.getByRole("heading", { name: "Keep Writing" })).toBeVisible();
  expect(await storedSessions(page)).toHaveLength(0);
});

test("blind mode leaves only the current line clear", async ({ page }) => {
  await openActivity(page, "keep-writing");
  await choose(page, "Adjust", "Blur all but the current line");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.keyboard.type("one\ntwo\nthree");
  const above = page.getByTestId("blind").locator("div").first();
  // 16 px of padding and two lines of 32 px.
  await expect.poll(async () => (await above.boundingBox())!.height).toBeCloseTo(80, 0);
});
