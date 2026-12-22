import { expect, it } from "vitest";
import { TrialRunner } from "@/lib/trials";
import { ANGLES, SHAPES, TIMING, generateTrials, score, type Cell } from "./engine";

const key = (cells: readonly Cell[]) => {
  const [x0, y0] = [Math.min(...cells.map((c) => c[0])), Math.min(...cells.map((c) => c[1]))];
  return cells.map(([x, y]) => `${x - x0},${y - y0}`).sort().join(" ");
};
const turn = (cells: readonly Cell[]): Cell[] => cells.map(([x, y]) => [-y, x]);
const turns = (cells: readonly Cell[]) => {
  const list = [cells];
  while (list.length < 4) list.push(turn(list.at(-1)!));
  return list.map(key);
};

it("uses only shapes that differ from their mirror image at every turn", () => {
  for (const shape of SHAPES) {
    expect(shape).toHaveLength(5);
    expect(turns(shape)).not.toContain(key(shape.map(([x, y]) => [-x, y])));
    // And from themselves turned, or two answers would look alike.
    expect(new Set(turns(shape)).size).toBe(4);
  }
});

it("crosses angle and mirroring evenly", () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const list = generateTrials(seed, { trials: 40 });
    for (const angle of ANGLES) {
      const own = list.filter((t) => Math.abs(t.turn) === angle);
      expect(own).toHaveLength(10);
      expect(own.filter((t) => t.mirrored)).toHaveLength(5);
    }
    expect(new Set(list.map((t) => t.shape)).size).toBe(5);
    expect(list.every((t) => (t.answer === "mirrored") === t.mirrored)).toBe(true);
  }
});

it("reports the median for each angle", () => {
  const runner = new TrialRunner(generateTrials(2, { trials: 40 }), TIMING, 1);
  let now = 0;
  runner.resume(now);
  while (runner.phase !== "done") {
    now += 10;
    if (runner.frame(now) && runner.phase === "open") {
      now += 1000 + Math.abs(runner.trial!.turn) * 5;
      runner.respond(runner.trial!.answer, now);
    }
  }
  expect(score(runner).byAngle.map((a) => Math.round(a.medianMs!))).toEqual([1000, 1300, 1600, 1900]);
});
