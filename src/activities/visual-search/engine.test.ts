import { expect, it } from "vitest";
import { TrialRunner } from "@/lib/trials";
import { SIZES, TIMING, generateTrials, score, slope } from "./engine";

it("balances sizes and answers, and hides the target among both kinds of others", () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const trials = generateTrials(seed, { trials: 48 });
    for (const size of SIZES) {
      for (const answer of ["there", "absent"]) expect(trials.filter((t) => t.size === size && t.answer === answer)).toHaveLength(8);
    }
    for (const { items, size, answer } of trials) {
      const count = (kind: string) => items.filter((i) => i.kind === kind).length;
      expect(items).toHaveLength(size);
      expect(count("filled-circle")).toBe(answer === "there" ? 1 : 0);
      expect(count("hollow-circle")).toBe(size / 2);
      // No two shapes touch: centres are at least 0.7 cells apart.
      const gaps = items.flatMap((a, i) => items.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
      expect(Math.min(...gaps)).toBeGreaterThan(0.69);
    }
  }
});

it("finds the extra time per shape", () => {
  const runner = new TrialRunner(generateTrials(3, { trials: 48 }), TIMING, 1);
  let now = 0;
  runner.resume(now);
  while (runner.phase !== "done") {
    now += 1;
    if (runner.frame(now) && runner.phase === "open") {
      const { size, answer } = runner.trial!;
      now += 400 + size * 25 * (answer === "there" ? 1 : 2);
      runner.respond(answer, now);
    }
  }
  const result = score(runner);
  expect(result.correct).toBe(48);
  expect(result.bySize.map((b) => b.medianMs)).toEqual([600, 800, 1000]);
  expect(result.perItemMs).toBeCloseTo(25);
  expect(slope([{ x: 0, y: 1 }, { x: 2, y: 5 }])).toBe(2);
});
