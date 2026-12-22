import { describe, expect, it } from "vitest";
import { TrialRunner, costOf, scoreCondition, summarise, type Trial, type TrialRecord } from "./trials";

const trials = (n: number): Trial[] =>
  Array.from({ length: n }, (_, i) => ({ answer: i % 2 ? "b" : "a", condition: i % 2 ? "hard" : "easy" }));
const timing = { gapMs: [500, 800], limitMs: 2000, feedbackMs: 0 } as const;

/** Runs at 60 frames a second and answers `delay(i)` ms after each onset. */
function play(runner: TrialRunner<Trial>, answer: (i: number) => { action: string; ms: number } | null) {
  let now = 1000;
  runner.resume(now);
  while (runner.phase !== "done") {
    now += 1000 / 60;
    const { index } = runner;
    if (runner.frame(now) && runner.phase === "open") {
      const a = answer(index);
      if (a) {
        now += a.ms;
        runner.respond(a.action, now);
      }
    }
  }
  return runner;
}

describe("TrialRunner", () => {
  it("measures from the frame that shows the stimulus", () => {
    const r = play(new TrialRunner(trials(10), timing, 1), (i) => ({ action: i % 2 ? "b" : "a", ms: 300 + i }));
    expect(r.records.map((x) => Math.round(x.ms!))).toEqual([300, 301, 302, 303, 304, 305, 306, 307, 308, 309]);
    expect(r.records.every((x) => x.correct)).toBe(true);
  });

  it("marks wrong and missing answers", () => {
    const r = play(new TrialRunner(trials(4), timing, 1), (i) => (i < 2 ? { action: "a", ms: 400 } : null));
    expect(r.records.map((x) => x.correct)).toEqual([true, false, false, false]);
    expect(summarise(r.records, r.early)).toMatchObject({ correct: 1, total: 4, misses: 2 });
  });

  it("counts doing nothing as correct when nothing was called for", () => {
    const r = new TrialRunner([{ answer: null, condition: "stop" }], timing, 1);
    play(r, () => null);
    expect(r.records[0]).toMatchObject({ correct: true, response: null });
    expect(r.missesInRow).toBe(0);
  });

  it("repeats a trial after a response in the gap or under 100 ms", () => {
    const r = new TrialRunner(trials(2), timing, 1);
    r.resume(0);
    expect(r.respond("a", 100)).toBe(true);
    expect(r.phase).toBe("gap");
    // The wait starts over from the early press.
    r.frame(599);
    expect(r.phase).toBe("gap");
    r.frame(901);
    expect(r.phase).toBe("open");
    r.respond("a", 1000);
    expect(r).toMatchObject({ early: 2, phase: "gap", index: 0 });
    r.frame(2000);
    r.respond("a", 2100);
    expect(r.records).toHaveLength(1);
  });

  it("repeats the current trial after a pause", () => {
    const r = new TrialRunner(trials(3), timing, 1);
    r.resume(0);
    r.frame(900);
    expect(r.phase).toBe("open");
    r.resume(50_000);
    expect(r).toMatchObject({ phase: "gap", index: 0 });
    expect(r.records).toHaveLength(0);
  });

  it("does not accept an answer after the limit", () => {
    const r = new TrialRunner(trials(2), timing, 1);
    r.resume(0);
    r.frame(900);
    r.respond("a", 2900);
    expect(r.records[0]).toMatchObject({ response: null, ms: null, correct: false });
  });

  it("keeps showing the answered trial during feedback", () => {
    const r = new TrialRunner(trials(2), { ...timing, feedbackMs: 600 }, 1);
    r.resume(0);
    r.frame(900);
    r.respond("b", 1300);
    expect(r).toMatchObject({ phase: "feedback", index: 0 });
    expect(r.respond("a", 1400)).toBe(false);
    r.frame(1900);
    expect(r).toMatchObject({ phase: "gap", index: 1 });
  });
});

describe("costs", () => {
  const record = (condition: string, ms: number | null, correct = true): TrialRecord => ({
    index: 0,
    condition,
    response: ms === null ? null : "a",
    ms,
    correct,
  });
  it("uses medians of correct answers only", () => {
    const records = [500, 510, 520, 530, 9000].map((ms) => record("easy", ms));
    records.push(record("easy", 100, false));
    expect(scoreCondition(records, "easy")).toEqual({ medianMs: 520, correct: 5, total: 6 });
  });
  it("is the hard median minus the easy one", () => {
    const r = play(new TrialRunner(trials(20), timing, 3), (i) =>
      i % 2 ? { action: "b", ms: 620 } : { action: "a", ms: 500 },
    );
    expect(costOf(r, "easy", "hard").costMs).toBeCloseTo(120);
  });
  it("reports nothing rather than a median of a few answers", () => {
    const r = play(new TrialRunner(trials(20), timing, 3), (i) => ({ action: "a", ms: 500 + i }));
    expect(costOf(r, "easy", "hard")).toMatchObject({ costMs: null, hard: { medianMs: null, correct: 0, total: 10 } });
  });
});
