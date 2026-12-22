import { describe, expect, it } from "vitest";
import { PATTERNS, breathAt, clampPattern, cycleMs, sessionMs, type BreathingConfig } from "./engine";

const config = (change: Partial<BreathingConfig>): BreathingConfig => ({
  name: "even",
  custom: [4, 0, 6, 0],
  minutes: 5,
  sound: false,
  ...change,
});

describe("breathAt", () => {
  it("follows even breathing", () => {
    expect(breathAt(PATTERNS.even, 0)).toMatchObject({ phase: "in", fullness: 0, remainingMs: 5500, count: 0 });
    expect(breathAt(PATTERNS.even, 2750).fullness).toBeCloseTo(0.5);
    expect(breathAt(PATTERNS.even, 5500)).toMatchObject({ phase: "out", fullness: 1 });
    expect(breathAt(PATTERNS.even, 11_000)).toMatchObject({ phase: "in", fullness: 0, count: 1 });
  });
  it("follows box breathing", () => {
    const phases = [1, 5, 9, 13, 17].map((s) => breathAt(PATTERNS.box, s * 1000).phase);
    expect(phases).toEqual(["in", "holdIn", "out", "holdOut", "in"]);
  });
  it("never jumps", () => {
    for (const pattern of [PATTERNS.even, PATTERNS.box, [2, 1, 7.5, 0.5] as const]) {
      let before = breathAt(pattern, 0).fullness;
      for (let t = 0; t < cycleMs(pattern) * 3; t += 16) {
        const { fullness } = breathAt(pattern, t);
        expect(Math.abs(fullness - before)).toBeLessThan(0.02);
        before = fullness;
      }
    }
  });
});

it("ends with a finished breath, at or just after the chosen time", () => {
  expect(sessionMs(config({ name: "box", minutes: 4 }))).toBe(240_000);
  expect(sessionMs(config({}))).toBe(308_000);
  expect(sessionMs(config({ name: "custom", minutes: 1 }))).toBe(60_000);
});

it("keeps custom patterns within reason", () => {
  expect(clampPattern([0, -1, 99, 3.26])).toEqual([2, 0, 12, 3.5]);
  expect(clampPattern([null, NaN, "x"])).toEqual([4, 4, 4, 4]);
});
