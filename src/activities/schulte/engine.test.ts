import { expect, it } from "vitest";
import { SIZES, SchulteEngine, generateGrid } from "./engine";

it.each(SIZES)("holds every number once at %d by %d", (size) => {
  for (let seed = 0; seed < 100; seed += 1) {
    const grid = generateGrid(seed, size);
    expect([...grid].sort((a, b) => a - b)).toEqual(Array.from({ length: size * size }, (_, i) => i + 1));
  }
  expect(generateGrid(1, size)).not.toEqual(generateGrid(2, size));
});

it("only accepts numbers in order and counts the rest as mistakes", () => {
  const e = new SchulteEngine(3, 1);
  const at = (n: number) => e.grid.indexOf(n);
  expect(e.choose(at(1), 50)).toBe(false);
  e.begin(1000);
  e.choose(at(2), 1500);
  expect(e).toMatchObject({ next: 1, mistakes: 1, wrong: at(2) });
  for (let n = 1; n <= 9; n += 1) e.choose(at(n), 1000 + n * 700);
  expect(e.done).toBe(true);
  expect(e.choose(at(1), 9999)).toBe(false);
  expect(e.result()).toEqual({ totalMs: 6300, mistakes: 1, medianStepMs: 700, size: 3 });
});
