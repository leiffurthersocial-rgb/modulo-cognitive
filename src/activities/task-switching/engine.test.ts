import { expect, it } from "vitest";
import { generateTrials, sideOf } from "./engine";

it("knows both rules", () => {
  expect([1, 4, 6, 7].map((d) => sideOf("parity", d))).toEqual(["left", "right", "right", "left"]);
  expect([1, 4, 6, 7].map((d) => sideOf("size", d))).toEqual(["left", "left", "right", "right"]);
});

it.each([8, 48])("switches on exactly half of %d trials, with equally hard digits", (trials) => {
  for (let seed = 0; seed < 300; seed += 1) {
    const list = generateTrials(seed, { trials });
    expect(list).toHaveLength(trials + 1);
    expect(list[0]!.condition).toBe("first");
    for (const condition of ["switch", "repeat"]) {
      const own = list.filter((t) => t.condition === condition);
      expect(own).toHaveLength(trials / 2);
      expect(own.filter((t) => sideOf("parity", t.digit) === sideOf("size", t.digit))).toHaveLength(trials / 4);
    }
    list.forEach((t, i) => {
      expect(t.answer).toBe(sideOf(t.rule, t.digit));
      if (i === 0) return;
      expect(t.digit).not.toBe(list[i - 1]!.digit);
      expect(t.rule !== list[i - 1]!.rule).toBe(t.condition === "switch");
    });
  }
});
