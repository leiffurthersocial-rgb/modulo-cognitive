import { describe, expect, it } from "vitest";
import { TrialRunner } from "@/lib/trials";
import { OPENING, TIMING, generateTrials, score } from "./engine";

it.each([15, 50, 100])("has exactly one no-go in five among %d, apart and not at the start", (trials) => {
  for (let seed = 0; seed < 300; seed += 1) {
    const kinds = generateTrials(seed, { trials }).map((t) => t.condition);
    expect(kinds).toHaveLength(trials);
    expect(kinds.filter((k) => k === "noGo")).toHaveLength(trials / 5);
    expect(kinds.slice(0, OPENING)).not.toContain("noGo");
    kinds.forEach((k, i) => expect(k === "noGo" && kinds[i + 1] === "noGo").toBe(false));
  }
});

describe("score", () => {
  const run = (respond: (condition: string) => boolean) => {
    const runner = new TrialRunner(generateTrials(4, { trials: 50 }), TIMING, 1);
    let now = 0;
    runner.resume(now);
    while (runner.phase !== "done") {
      now += 16;
      if (runner.frame(now) && runner.phase === "open" && respond(runner.trial!.condition)) {
        now += 320;
        runner.respond("go", now);
      }
    }
    return score(runner);
  };
  it("separates the two kinds of error", () => {
    expect(run((c) => c === "go")).toMatchObject({ commissions: 0, omissions: 0, medianMs: 320, goTotal: 40, noGoTotal: 10 });
    expect(run(() => true)).toMatchObject({ commissions: 10, omissions: 0 });
    expect(run(() => false)).toMatchObject({ commissions: 0, omissions: 40, medianMs: null });
  });
});
