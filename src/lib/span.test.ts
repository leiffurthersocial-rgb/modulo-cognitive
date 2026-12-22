import { describe, expect, it } from "vitest";
import { SHORTEST, SpanEngine, nextLength, startLength, type SpanConfig } from "./span";

const timing = { leadMs: 500, onMs: 700, offMs: 300, feedbackMs: 1000 };
const config: SpanConfig = { backward: false, start: 4, trials: 10 };
const count = (_: unknown, length: number) => Array.from({ length }, (_, i) => i);

function play(c: SpanConfig, answer: (e: SpanEngine) => number[]) {
  const e = new SpanEngine(c, timing, count, 1);
  let now = 0;
  e.resume(now);
  while (e.phase !== "done") {
    now += 1000 / 60;
    e.frame(now);
    if (e.phase === "recall") answer(e).forEach((s) => e.enter(s, now));
  }
  return e.result();
}

describe("nextLength", () => {
  const t = (length: number, correct: boolean) => ({ length, correct });
  it.each([
    ["longer after a right answer", 5, [t(5, true)], 6],
    ["same after one wrong", 5, [t(5, false)], 5],
    ["shorter after two wrong", 5, [t(5, false), t(5, false)], 4],
    ["same when the earlier miss was at another length", 4, [t(5, false), t(4, false)], 4],
    ["never too short", SHORTEST, [t(SHORTEST, false), t(SHORTEST, false)], SHORTEST],
  ])("%s", (_, length, trials, expected) => expect(nextLength(length, trials)).toBe(expected));
});

describe("SpanEngine", () => {
  it("grows with every right answer", () => {
    const r = play(config, (e) => e.expected);
    expect(r.trials.map((t) => t.length)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect(r.best).toBe(13);
  });
  it("settles around the limit of someone who can hold six", () => {
    const r = play(config, (e) => (e.length <= 6 ? e.expected : e.expected.map(() => 0)));
    expect(r.best).toBe(6);
    expect(Math.max(...r.trials.map((t) => t.length))).toBe(7);
  });
  it("wants the reverse order in backward mode", () => {
    const backward = { ...config, backward: true };
    expect(play(backward, (e) => [...e.sequence].reverse()).best).toBe(13);
    expect(play(backward, (e) => e.sequence).best).toBe(0);
  });
  it("shows each item for its time and nothing in between", () => {
    const e = new SpanEngine(config, timing, count, 1);
    e.resume(0);
    const seen: [number, number | null][] = [];
    for (let now = 0; now < 5000; now += 10) if (e.frame(now)) seen.push([now, e.shown]);
    expect(seen).toEqual([
      [500, 0], [1200, null], [1500, 1], [2200, null], [2500, 2], [3200, null], [3500, 3], [4200, null], [4500, null],
    ]);
    expect(e.phase).toBe("recall");
  });
  it("ignores answers while showing, and lets one be taken back", () => {
    const e = new SpanEngine(config, timing, count, 1);
    e.resume(0);
    e.frame(600);
    expect(e.enter(0, 600)).toBe(false);
    e.frame(4500);
    e.enter(3, 4600);
    expect(e.erase()).toBe(true);
    expect(e.erase()).toBe(false);
    [0, 1, 2, 3].forEach((s) => e.enter(s, 4700));
    expect(e.trials).toEqual([{ length: 4, correct: true }]);
  });
  it("shows a new sequence after a pause, without counting the old one", () => {
    const random = (r: () => number, length: number) => Array.from({ length }, () => Math.floor(r() * 1000));
    const e = new SpanEngine(config, timing, random, 1);
    e.resume(0);
    const first = e.sequence;
    e.frame(2000);
    e.resume(9000);
    expect(e.sequence).not.toEqual(first);
    expect(e.trials).toHaveLength(0);
  });
  it("adapts and ends properly when paused during feedback", () => {
    const e = new SpanEngine({ ...config, trials: 1 }, timing, count, 1);
    e.resume(0);
    e.frame(4500);
    e.expected.forEach((s) => e.enter(s, 4600));
    e.resume(20_000);
    expect(e.phase).toBe("done");
    expect(e.length).toBe(5);
  });
});

it("starts one below the recent usual best", () => {
  expect(startLength([], 4)).toBe(4);
  expect(startLength([5, 7, 6, 8], 4)).toBe(6);
  expect(startLength([0], 4)).toBe(SHORTEST);
});
