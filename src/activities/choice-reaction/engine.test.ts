import { expect, it } from "vitest";
import { generateTrials } from "./engine";

it.each([2, 4] as const)("uses each of %d squares equally often", (options) => {
  for (let seed = 0; seed < 200; seed += 1) {
    const counts = new Map<string, number>();
    for (const t of generateTrials(seed, { options, trials: 24 })) counts.set(t.answer!, (counts.get(t.answer!) ?? 0) + 1);
    expect([...counts.values()]).toEqual(Array(options).fill(24 / options));
  }
});

it("orders them differently for each seed", () => {
  const order = (seed: number) => generateTrials(seed, { options: 4, trials: 24 }).map((t) => t.answer).join("");
  expect(new Set(Array.from({ length: 50 }, (_, s) => order(s))).size).toBe(50);
  expect(order(7)).toBe(order(7));
});
