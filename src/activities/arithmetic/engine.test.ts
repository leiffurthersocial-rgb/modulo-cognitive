import { describe, expect, it } from "vitest";
import { createRandom } from "@/lib/random";
import { ArithmeticEngine, FEEDBACK_MS, MAX_LEVEL, OPERATIONS, makeProblem, nextLevel, type ArithmeticConfig } from "./engine";

it.each(OPERATIONS)("%s has whole, positive answers at every level", (operation) => {
  const random = createRandom(5);
  for (let level = 1; level <= MAX_LEVEL; level += 1) {
    for (let i = 0; i < 300; i += 1) {
      const { a, b, answer } = makeProblem(random, operation, level);
      const value = { add: a + b, subtract: a - b, multiply: a * b, divide: a / b }[operation];
      expect(answer).toBe(value);
      expect(Number.isInteger(answer) && answer > 0).toBe(true);
    }
  }
});

it("moves up after two right answers at a level and down after one wrong", () => {
  const a = (level: number, correct: boolean) => ({ level, correct, ms: 1000 });
  expect(nextLevel(3, [a(3, true)])).toBe(3);
  expect(nextLevel(3, [a(3, true), a(3, true)])).toBe(4);
  // One right answer at the new level isn't two.
  expect(nextLevel(4, [a(3, true), a(4, true)])).toBe(4);
  expect(nextLevel(4, [a(4, false)])).toBe(3);
  expect(nextLevel(1, [a(1, false)])).toBe(1);
  expect(nextLevel(MAX_LEVEL, [a(MAX_LEVEL, true), a(MAX_LEVEL, true)])).toBe(MAX_LEVEL);
});

describe("ArithmeticEngine", () => {
  const config: ArithmeticConfig = { operations: ["add", "multiply"], minutes: 1, level: 3 };
  const answer = (e: ArithmeticEngine, value: number, now: number) => {
    for (const d of String(value)) e.type(d);
    return e.submit(now);
  };

  it("settles at the level someone can do", () => {
    const e = new ArithmeticEngine(config, 9);
    let now = 0;
    e.resume(now);
    while (e.phase !== "done") {
      now += 1500;
      if (!e.frame(now)) answer(e, e.problem.level <= 5 ? e.problem.answer : e.problem.answer + 1, now);
    }
    expect(e.result().level).toBeGreaterThanOrEqual(5);
    expect(e.result().level).toBeLessThanOrEqual(6);
    expect(e.result().medianMs).toBe(1500);
  });

  it("stops the clock during feedback and pauses", () => {
    const e = new ArithmeticEngine(config, 1);
    e.resume(0);
    answer(e, 99999, 10_000);
    expect(e.phase).toBe("feedback");
    expect(e.remaining(11_000)).toBe(50_000);
    e.frame(10_000 + FEEDBACK_MS);
    expect(e.phase).toBe("asking");
    e.suspend();
    e.resume(500_000);
    expect(e.remaining(500_000)).toBe(50_000);
    e.frame(550_000);
    expect(e.phase).toBe("done");
  });

  it("ignores an empty answer and one after time is up", () => {
    const e = new ArithmeticEngine(config, 1);
    e.resume(0);
    expect(e.submit(100)).toBe(false);
    expect(answer(e, 1, 60_001)).toBe(false);
    expect(e.result()).toMatchObject({ total: 0, medianMs: null });
  });
});
