import { describe, expect, it } from "vitest";
import { CENTRES, GlanceEngine, TIMES_MS, generateTrials, startLevel } from "./engine";

const config = { clutter: false, trials: 24, level: 3 };

function play(hz: number, right: (level: number) => boolean) {
  const e = new GlanceEngine(config, 600, 5);
  let now = 1000;
  let frames = 0;
  e.resume(now);
  while (e.phase !== "done") {
    now += 1000 / hz;
    e.frame(now);
    if (++frames > 1e6) throw new Error("never ends");
    if (e.phase === "centre") e.chooseCentre(e.trial.centre);
    if (e.phase === "place") e.choosePlace(right(e.level) ? e.trial.direction : (e.trial.direction + 1) % 8, now);
  }
  return e;
}

it("uses every direction, ring and centre equally often", () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const trials = generateTrials(seed, 24);
    for (let d = 0; d < 8; d += 1) expect(trials.filter((t) => t.direction === d)).toHaveLength(3);
    for (let r = 0; r < 3; r += 1) expect(trials.filter((t) => t.ring === r)).toHaveLength(8);
    for (const c of CENTRES) expect(trials.filter((t) => t.centre === c)).toHaveLength(12);
  }
});

describe("time on screen", () => {
  it.each([60, 90, 120])("is within half a frame of what is meant at %d Hz", (hz) => {
    for (const { level, shownMs } of play(hz, () => true).records) {
      expect(Math.abs(shownMs - TIMES_MS[level - 1]!)).toBeLessThanOrEqual(500 / hz + 1);
    }
  });
  it("is reported as it was, not as it was meant, when a screen is too slow", () => {
    expect(Math.min(...play(30, () => true).records.map((r) => r.shownMs))).toBeCloseTo(1000 / 30, 0);
  });
});

it("settles where answers start to go wrong", () => {
  const { thresholdMs, total, centreRight } = play(60, (level) => level < 8).result();
  expect(thresholdMs).toBeGreaterThanOrEqual(95);
  expect(thresholdMs).toBeLessThanOrEqual(135);
  expect([total, centreRight]).toEqual([24, 24]);
});

it("needs both answers right, and takes none too soon", () => {
  const e = new GlanceEngine(config, 600, 1);
  e.resume(0);
  expect(e.chooseCentre("square")).toBe(false);
  for (let t = 16; e.phase !== "centre"; t += 16) e.frame(t);
  expect(e.choosePlace(0, 0)).toBe(false);
  e.chooseCentre(e.trial.centre === "square" ? "diamond" : "square");
  e.choosePlace(e.trial.direction, 5000);
  expect(e.records[0]).toMatchObject({ centreRight: false, placeRight: true, correct: false });
  expect(e.level).toBe(2);
});

it("repeats the trial a pause interrupted", () => {
  const e = new GlanceEngine(config, 600, 1);
  e.resume(0);
  for (let t = 16; e.phase !== "centre"; t += 16) e.frame(t);
  e.resume(9000);
  expect(e.phase).toBe("wait");
  expect(e.records).toHaveLength(0);
});

it("starts a little easier than last time", () => {
  expect(startLevel(undefined)).toBe(3);
  expect(startLevel(100)).toBe(6);
  expect(startLevel(16.7)).toBe(11);
  expect(startLevel(500)).toBe(1);
  expect(startLevel(5)).toBe(11);
});
