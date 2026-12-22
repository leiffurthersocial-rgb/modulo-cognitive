import { describe, expect, it } from "vitest";
import {
  LURES,
  NBackEngine,
  SCORED_TRIALS,
  STIMULUS_MS,
  SYMBOLS,
  TARGETS,
  TRIAL_MS,
  generateBlock,
  isLure,
  isTarget,
  nextLevel,
  scoreStream,
  type Mode,
  type NBackConfig,
  type StreamScore,
} from "./engine";

const config = (level: number, mode: Mode = "dual"): NBackConfig => ({
  mode,
  adaptive: true,
  level,
  scoredTrials: SCORED_TRIALS,
  targets: TARGETS,
  lures: LURES,
});

describe("sequences", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])("are exact at %d-back over 500 seeds", (n) => {
    for (let seed = 0; seed < 500; seed += 1) {
      for (const sequence of Object.values(generateBlock(seed, config(n)))) {
        expect(sequence).toHaveLength(SCORED_TRIALS + n);
        const targets = sequence.flatMap((_, i) => (isTarget(sequence, i, n) ? [i] : []));
        const lures = sequence.flatMap((_, i) => (isLure(sequence, i, n) ? [i] : []));
        expect(targets).toHaveLength(TARGETS);
        expect(targets[0]).toBeGreaterThanOrEqual(n);
        expect(lures).toHaveLength(LURES);
        expect(lures.some((i) => targets.includes(i))).toBe(false);
        // Judge targets and lures without the helpers, straight from the definition.
        for (const i of lures) {
          expect(sequence[i]).not.toBe(sequence[i - n]);
          expect([sequence[i - n - 1], n > 1 ? sequence[i - n + 1] : undefined]).toContain(sequence[i]);
        }
      }
    }
  });

  it("use every symbol and differ between streams and seeds", () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 50; seed += 1) {
      const { position, letter } = generateBlock(seed, config(2));
      position!.forEach((s) => seen.add(s));
      expect(position).not.toEqual(letter);
      expect(position).not.toEqual(generateBlock(seed + 1, config(2)).position);
      expect(position).toEqual(generateBlock(seed, config(2)).position);
    }
    expect(seen.size).toBe(SYMBOLS);
  });
});

describe("scoring", () => {
  // At 2-back: trials 2 and 5 are targets.
  const sequence = [1, 2, 1, 3, 4, 3, 5];
  it("keeps hits, misses and false alarms apart", () => {
    expect(scoreStream(sequence, new Set([2, 3, 6]), 2)).toEqual({
      targets: 2,
      hits: 1,
      misses: 1,
      falseAlarms: 2,
      others: 5,
    });
  });
  it("shows that never responding misses every target", () => {
    expect(scoreStream(sequence, new Set(), 2)).toMatchObject({ hits: 0, misses: 2, falseAlarms: 0 });
  });
});

describe("nextLevel", () => {
  const errors = (misses: number, falseAlarms = 0): StreamScore => ({
    targets: 6,
    hits: 6 - misses,
    misses,
    falseAlarms,
    others: 14,
  });
  it.each([
    ["up with 2 errors in each stream", 3, [errors(1, 1), errors(2)], 4],
    ["not up when one stream has 3", 3, [errors(0), errors(2, 1)], 3],
    ["stays with 5", 3, [errors(3, 2)], 3],
    ["down when any stream has 6", 3, [errors(0), errors(3, 3)], 2],
    ["never below 1", 1, [errors(6)], 1],
    ["never above 9", 9, [errors(0)], 9],
  ])("%s", (_, level, scores, expected) => {
    expect(nextLevel(level, scores)).toBe(expected);
  });
});

describe("NBackEngine", () => {
  const play = (respond: (engine: NBackEngine) => void) => {
    const engine = new NBackEngine(config(2, "position"), 11);
    engine.begin(1000);
    for (let now = 1000; !engine.done; now += 1000 / 60) if (engine.frame(now) && engine.lit) respond(engine);
    return engine;
  };

  it("lights each trial for 500 ms, 3 s apart, without drifting", () => {
    const engine = new NBackEngine(config(2, "position"), 1);
    engine.begin(0);
    const on: number[] = [];
    const off: number[] = [];
    for (let now = 0; !engine.done; now += 1000 / 60) {
      if (engine.frame(now) && !engine.done) (engine.lit ? on : off).push(now);
    }
    expect(on).toHaveLength(22);
    on.forEach((t, i) => {
      expect(t - i * TRIAL_MS).toBeGreaterThanOrEqual(0);
      expect(t - i * TRIAL_MS).toBeLessThan(17);
      expect(off[i]! - t).toBeGreaterThanOrEqual(STIMULUS_MS - 0.001);
      expect(off[i]! - t).toBeLessThan(STIMULUS_MS + 18);
    });
  });

  it("scores a perfect block and goes up", () => {
    const result = play((e) => {
      if (isTarget(e.sequences.position!, e.trial, 2)) e.respond("position");
    }).result();
    expect(result).toMatchObject({ level: 2, nextLevel: 3 });
    expect(result.scores.position).toMatchObject({ hits: 6, misses: 0, falseAlarms: 0 });
  });

  it("goes down for someone who never responds, and for someone who always does", () => {
    expect(play(() => {}).result().nextLevel).toBe(1);
    expect(play((e) => e.respond("position")).result().nextLevel).toBe(1);
  });

  it("counts one response per trial and ignores streams not in play", () => {
    const engine = new NBackEngine(config(2, "position"), 1);
    engine.begin(0);
    expect(engine.respond("position")).toBe(false);
    engine.frame(0);
    expect(engine.respond("position")).toBe(true);
    expect(engine.respond("position")).toBe(false);
    expect(engine.respond("letter")).toBe(false);
  });

  it("keeps the level in fixed play", () => {
    const engine = new NBackEngine({ ...config(4, "position"), adaptive: false }, 1);
    expect(engine.result().nextLevel).toBe(4);
  });
});
