import { expect, it } from "vitest";
import { generateTrials } from "./engine";

it("crosses direction and condition evenly", () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const list = generateTrials(seed, { trials: 48 });
    for (const answer of ["left", "right"]) {
      for (const condition of ["congruent", "incongruent"]) {
        const own = list.filter((t) => t.answer === answer && t.condition === condition);
        expect(own).toHaveLength(12);
        expect(own.every((t) => (t.neighbours === answer) === (condition === "congruent"))).toBe(true);
      }
    }
  }
});
