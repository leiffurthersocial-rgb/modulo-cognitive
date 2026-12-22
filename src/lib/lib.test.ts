import { describe, expect, it } from "vitest";
import { binValues, ticks } from "./axis";
import { isBindable, keyLabel } from "./keys";
import { createRandom, uniform } from "./random";
import { defaultSettings, parseSettings } from "./settings";
import { median, quantile } from "./stats";
import { eventTime } from "./timing";

describe("stats", () => {
  it("interpolates quantiles and leaves the input alone", () => {
    const values = [4, 1, 3, 2];
    expect(median(values)).toBe(2.5);
    expect(quantile(values, 0.25)).toBe(1.75);
    expect(values).toEqual([4, 1, 3, 2]);
    expect(median([])).toBeNaN();
  });
});

describe("random", () => {
  it("is repeatable and evenly spread", () => {
    const a = createRandom(42);
    const b = createRandom(42);
    const draws = Array.from({ length: 10_000 }, () => uniform(a, 0, 10));
    expect(draws.slice(0, 5)).toEqual(Array.from({ length: 5 }, () => uniform(b, 0, 10)));
    for (let i = 0; i < 10; i += 1) {
      const share = draws.filter((d) => Math.floor(d) === i).length;
      expect(share).toBeGreaterThan(850);
      expect(share).toBeLessThan(1150);
    }
  });
});

describe("eventTime", () => {
  it("uses the event's time unless it is impossible", () => {
    expect(eventTime({ timeStamp: 990 }, 1000)).toBe(990);
    expect(eventTime({ timeStamp: 0 }, 1000)).toBe(1000);
    expect(eventTime({ timeStamp: 1.7e12 }, 1000)).toBe(1000);
  });
});

describe("settings", () => {
  it("falls back to defaults for anything unreadable", () => {
    for (const raw of [null, "", "{", "[]", "3", '"x"']) expect(parseSettings(raw)).toEqual(defaultSettings);
  });
  it("keeps valid fields and drops invalid ones", () => {
    const raw = JSON.stringify({ version: 1, theme: "dark", motion: "fast", bindings: { a: "KeyF", b: 3 } });
    expect(parseSettings(raw)).toEqual({ ...defaultSettings, theme: "dark", bindings: { a: "KeyF" } });
  });
});

describe("keys", () => {
  it("names keys and protects the ones the shell needs", () => {
    expect([keyLabel("KeyF"), keyLabel("Digit1"), keyLabel("Space")]).toEqual(["F", "1", "Space"]);
    expect(["Escape", "Tab", "Enter", "F5", "ShiftLeft", ""].some(isBindable)).toBe(false);
    expect(["Space", "KeyF", "ArrowLeft"].every(isBindable)).toBe(true);
  });
});

describe("axis", () => {
  it("picks round ticks inside the range", () => {
    expect(ticks(243, 312, 3)).toEqual([250, 300]);
  });
  it("puts every value in a bin and respects the limit", () => {
    const values = [101, 149, 150, 420, 1999];
    const { bins } = binValues(values, 11);
    expect(bins.length).toBeLessThanOrEqual(11);
    expect(bins.flatMap((b) => b.values).sort((a, b) => a - b)).toEqual(values);
  });
});
