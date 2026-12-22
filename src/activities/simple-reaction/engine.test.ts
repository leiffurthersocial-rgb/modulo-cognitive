import { describe, expect, it } from "vitest";
import {
  FEEDBACK_MS,
  MAX_WAIT_MS,
  MIN_WAIT_MS,
  ReactionEngine,
  TIMEOUT_MS,
  summarise,
} from "./engine";

const FRAME = 1000 / 60;

/** Advances frame by frame until the phase is reached; returns that frame's time. */
function until(engine: ReactionEngine, phase: string, from: number): number {
  let now = from;
  for (let i = 0; i < 2000; i += 1) {
    now += FRAME;
    engine.frame(now);
    if (engine.phase === phase) return now;
  }
  throw new Error(`never reached ${phase}`);
}

/** Plays a full run, answering each onset after the next delay in the list. */
function play(seed: number, delays: number[]) {
  const engine = new ReactionEngine({ trials: delays.length }, seed);
  engine.resume(0);
  const waits: number[] = [];
  let now = 0;
  for (const delay of delays) {
    const onset = until(engine, "lit", now);
    waits.push(onset - now);
    engine.respond(onset + delay);
    now = onset + delay;
    now = until(engine, engine.times.length === delays.length ? "done" : "waiting", now);
  }
  return { engine, waits };
}

describe("ReactionEngine", () => {
  it("measures from the frame that lit the square to the event's own time", () => {
    const { engine } = play(1, [210.4, 305.2, 250]);
    expect(engine.times).toHaveLength(3);
    [210.4, 305.2, 250].forEach((ms, i) => expect(engine.times[i]).toBeCloseTo(ms, 6));
  });

  it("waits between 1.5 and 4 seconds, over many seeds", () => {
    const all: number[] = [];
    for (let seed = 0; seed < 300; seed += 1) all.push(...play(seed, [200, 200, 200]).waits);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(MIN_WAIT_MS);
    expect(Math.max(...all)).toBeLessThanOrEqual(MAX_WAIT_MS + FRAME);
    // The whole range is used, so the wait can't be learned.
    expect(Math.min(...all)).toBeLessThan(MIN_WAIT_MS + 50);
    expect(Math.max(...all)).toBeGreaterThan(MAX_WAIT_MS - 50);
  });

  it("repeats a run exactly from its seed", () => {
    expect(play(7, [200, 200]).waits).toEqual(play(7, [200, 200]).waits);
    expect(play(7, [200, 200]).waits).not.toEqual(play(8, [200, 200]).waits);
  });

  it("counts a press during the wait as a false start and repeats the trial", () => {
    const engine = new ReactionEngine({ trials: 1 }, 1);
    engine.resume(0);
    expect(engine.respond(500)).toBe(true);
    expect(engine.outcome).toEqual({ kind: "early" });
    const onset = until(engine, "lit", 500);
    expect(onset).toBeGreaterThanOrEqual(500 + FEEDBACK_MS + MIN_WAIT_MS);
    engine.respond(onset + 230);
    until(engine, "done", onset + 230);
    expect(engine.result()).toMatchObject({ falseStarts: 1, misses: 0 });
    expect(engine.times).toHaveLength(1);
  });

  it.each([
    [-5, "early", 1],
    [99.9, "anticipation", 1],
    [100, "hit", 0],
  ])("treats a response at %d ms as %s", (ms, kind, falseStarts) => {
    const engine = new ReactionEngine({ trials: 1 }, 3);
    engine.resume(0);
    const onset = until(engine, "lit", 0);
    // Work from a round onset so the boundary is exact.
    engine.respond(onset + ms + (ms === 100 ? 1e-9 : 0));
    expect(engine.outcome?.kind).toBe(kind);
    expect(engine.falseStarts).toBe(falseStarts);
    expect(engine.times).toHaveLength(1 - falseStarts);
  });

  it("counts a miss after the time limit, and a response resets the row", () => {
    const engine = new ReactionEngine({ trials: 5 }, 4);
    engine.resume(0);
    let now = until(engine, "lit", 0);
    const missed = until(engine, "feedback", now);
    expect(missed - now).toBeGreaterThanOrEqual(TIMEOUT_MS);
    now = until(engine, "lit", missed);
    now = until(engine, "feedback", now);
    expect(engine.missesInRow).toBe(2);
    now = until(engine, "lit", now);
    engine.respond(now + 200);
    expect(engine).toMatchObject({ misses: 2, missesInRow: 0 });
    expect(engine.times).toHaveLength(1);
  });

  it("ignores presses during feedback, before starting and when done", () => {
    const engine = new ReactionEngine({ trials: 1 }, 5);
    expect(engine.respond(1)).toBe(false);
    engine.resume(0);
    const onset = until(engine, "lit", 0);
    engine.respond(onset + 200);
    expect(engine.respond(onset + 260)).toBe(false);
    until(engine, "done", onset + 260);
    expect(engine.respond(onset + 5000)).toBe(false);
    expect(engine.result()).toMatchObject({ falseStarts: 0, misses: 0 });
  });

  it("drops the interrupted trial and starts a new wait after a pause", () => {
    const engine = new ReactionEngine({ trials: 2 }, 6);
    engine.resume(0);
    const onset = until(engine, "lit", 0);
    engine.suspend();
    expect(engine.frame(onset + 60_000)).toBe(false);
    expect(engine.respond(onset + 60_000)).toBe(false);
    engine.resume(100_000);
    expect(until(engine, "lit", 100_000)).toBeGreaterThanOrEqual(100_000 + MIN_WAIT_MS);
    expect(engine.result()).toMatchObject({ times: [], falseStarts: 0, misses: 0 });
  });
});

describe("summarise", () => {
  it("reports the median and quartiles, unmoved by one slow trial", () => {
    const r = summarise([200, 210, 220, 230, 1900], 2, 1);
    expect(r).toMatchObject({ medianMs: 220, q1Ms: 210, q3Ms: 230, falseStarts: 2, misses: 1 });
  });
  it("averages the middle two for an even count", () => {
    expect(summarise([240, 200, 220, 230], 0, 0).medianMs).toBe(225);
  });
});
