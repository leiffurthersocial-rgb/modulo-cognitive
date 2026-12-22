import { describe, expect, it } from "vitest";
import { LOCK_MS, WritingEngine, countWords, isRefused, isTyping, type WritingConfig } from "./engine";

const config = (change: Partial<WritingConfig> = {}): WritingConfig => ({
  goal: { kind: "time", minutes: 3 },
  idleSeconds: 5,
  gentle: false,
  blind: false,
  prompt: false,
  ...change,
});

/** Types every `gap` ms from `from` until `to`. */
function typeUntil(e: WritingEngine, from: number, to: number, gap = 1000) {
  for (let t = from; t <= to; t += gap) e.type(t, 1);
}

describe("WritingEngine", () => {
  it("does nothing until the first keystroke", () => {
    const e = new WritingEngine(config());
    expect(e.tick(1e7)).toBe("ready");
    expect(e.elapsed(1e7)).toBe(0);
    e.type(1e7, 1);
    expect(e.elapsed(1e7 + 1000)).toBe(1000);
  });

  it("erases exactly at the limit, not before", () => {
    const e = new WritingEngine(config());
    e.type(1000, 1);
    expect(e.tick(5999)).toBe("writing");
    expect(e.tick(6000)).toBe("erased");
    expect(e.elapsed(99_999)).toBe(5000);
  });

  it("refuses a keystroke that comes after the limit, even before a frame notices", () => {
    const e = new WritingEngine(config());
    e.type(0, 1);
    expect(e.type(5001, 2)).toBe(false);
    expect(e.phase).toBe("erased");
    expect(e.type(5002, 2)).toBe(false);
  });

  it("fades from a quarter of the limit up to the end", () => {
    const e = new WritingEngine(config());
    e.type(0, 1);
    expect(e.danger(1250)).toBe(0);
    expect(e.danger(3125)).toBeCloseTo(0.5);
    expect(e.danger(5000)).toBe(1);
  });

  it("becomes safe at the time goal and stays safe", () => {
    const e = new WritingEngine(config());
    typeUntil(e, 0, 179_000);
    expect(e.phase).toBe("writing");
    expect(e.tick(180_000)).toBe("safe");
    expect(e.tick(1e9)).toBe("safe");
    expect(e.danger(1e9)).toBe(0);
  });

  it("is safe if the goal fell before the limit, however late that is noticed", () => {
    const e = new WritingEngine(config());
    typeUntil(e, 0, 178_000);
    // The tab was hidden from here on: the goal came at 180 s, the limit at 183 s.
    expect(e.tick(500_000)).toBe("safe");
  });

  it("is erased if the limit fell first while the tab was hidden", () => {
    const e = new WritingEngine(config());
    typeUntil(e, 0, 170_000);
    expect(e.tick(500_000)).toBe("erased");
  });

  it("becomes safe at the word goal", () => {
    const e = new WritingEngine(config({ goal: { kind: "words", words: 150 } }));
    e.type(0, 149);
    expect(e.phase).toBe("writing");
    e.type(100, 150);
    expect(e.phase).toBe("safe");
  });

  it("locks instead of erasing in gentle mode, then gives a fresh limit", () => {
    const e = new WritingEngine(config({ gentle: true }));
    e.type(0, 1);
    expect(e.tick(5000)).toBe("locked");
    expect(e.type(6000, 2)).toBe(false);
    expect(e.lockRemaining(6000)).toBe(LOCK_MS - 1000);
    expect(e.tick(64_999)).toBe("locked");
    expect(e.tick(65_000)).toBe("writing");
    expect(e.danger(65_000)).toBe(0);
    e.type(66_000, 2);
    // 5 s before the lock and 1 s after it.
    expect(e.elapsed(66_000)).toBe(6000);
  });

  it("does not count a long absence during the lock as writing", () => {
    const e = new WritingEngine(config({ gentle: true }));
    e.type(0, 1);
    e.tick(5000);
    expect(e.tick(900_000)).toBe("writing");
    expect(e.elapsed(900_000)).toBe(5000);
  });
});

describe("input", () => {
  it("counts typing and input methods, not deleting", () => {
    expect(["insertText", "insertCompositionText", "insertLineBreak"].every(isTyping)).toBe(true);
    expect(["deleteContentBackward", "insertFromPaste", "historyUndo", "formatBold"].some(isTyping)).toBe(false);
  });
  it("refuses pasting and undoing", () => {
    expect(["insertFromPaste", "insertFromDrop", "historyUndo", "historyRedo"].every(isRefused)).toBe(true);
    expect(isRefused("insertText")).toBe(false);
  });
});

describe("countWords", () => {
  it.each([
    ["", 0],
    ["  \n ", 0],
    ["one two  three\nfour", 4],
    ["don’t re-read – ever.", 3],
    ["Zürich, 1998!", 2],
    ["- - -", 0],
  ])("%j has %d", (text, n) => expect(countWords(text)).toBe(n));
});
