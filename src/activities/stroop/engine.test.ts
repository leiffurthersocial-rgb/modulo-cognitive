import { expect, it } from "vitest";
import { SLOTS, generateTrials } from "./engine";

it.each([8, 48])("balances %d trials over 300 seeds", (trials) => {
  for (let seed = 0; seed < 300; seed += 1) {
    const list = generateTrials(seed, { trials });
    expect(list).toHaveLength(trials);
    expect(list.filter((t) => t.condition === "congruent")).toHaveLength(trials / 2);
    for (const ink of [0, 1, 2, 3]) {
      for (const condition of ["congruent", "incongruent"]) {
        expect(list.filter((t) => t.ink === ink && t.condition === condition)).toHaveLength(trials / 8);
      }
    }
    list.forEach((t, i) => {
      // The answer is always the ink, never the word.
      expect(t.answer).toBe(SLOTS[t.ink]);
      expect(t.condition === "congruent").toBe(t.word === t.ink);
      if (i > 0) expect(t.ink).not.toBe(list[i - 1]!.ink);
    });
  }
});
