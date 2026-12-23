import { expect, it } from "vitest";
import { createRandom } from "@/lib/random";
import { MAX_LEVEL, SeriesEngine, makeSeries, predictions } from "./engine";

const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);

it.each(levels)("level %d can be typed, varies, and no simpler rule gives another answer", (level) => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 500; seed += 1) {
    const { terms, answer } = makeSeries(createRandom(seed), level);
    expect(terms).toHaveLength(6);
    for (const n of [...terms, answer]) expect(Number.isInteger(n) && n >= 0 && n <= 9999).toBe(true);
    for (const p of predictions(terms)) expect(p).toBe(answer);
    seen.add(terms.join());
  }
  expect(seen.size).toBeGreaterThan(9);
});

it.each([
  [[3, 6, 9, 12, 15, 18], 21],
  [[2, 6, 18, 54, 162, 486], 1458],
  [[1, 2, 4, 7, 11, 16], 22],
  [[2, 3, 5, 8, 13, 21], 34],
  [[5, 9, 7, 11, 9, 13], 11],
  [[3, 4, 6, 10, 18, 34], 66],
])("%j goes on with %d", (terms, next) => expect(predictions(terms)).toContain(next));

const start = (level = 2) => {
  const e = new SeriesEngine({ problems: 12, level }, 4);
  e.resume(0);
  return e;
};
const answer = (e: SeriesEngine, now: number) => {
  for (const d of `${e.series.answer}`) e.type(d);
  return e.submit(now);
};

it("climbs with right answers and ends after the last problem", () => {
  const e = start();
  for (let i = 1; i <= 12; i += 1) answer(e, i * 1000);
  expect(e.phase).toBe("done");
  expect(e.result()).toEqual({ level: 6, correct: 12, total: 12, medianMs: 1000 });
});

it("waits after a wrong answer or giving up, then gets easier", () => {
  const e = start(5);
  expect(e.submit(1)).toBe(false);
  e.giveUp(100);
  expect([e.phase, e.level]).toEqual(["feedback", 4]);
  expect(e.type("1")).toBe(false);
  e.submit(9000);
  expect(e.series.level).toBe(4);
});

it("leaves a pause out of the time", () => {
  const e = start();
  e.suspend(1000);
  e.resume(50_000);
  answer(e, 51_000);
  expect(e.answered[0]!.ms).toBe(2000);
});
