import { expect, it } from "vitest";
import { DOTS, MAX_TARGETS, PHASE_MS, RADIUS, TrackingEngine, nextTargets } from "./engine";

const config = { targets: 3, trials: 8 };

function play(capacity: number, seed = 1) {
  const e = new TrackingEngine(config, seed);
  let now = 0;
  e.resume(now);
  while (e.phase !== "done") {
    now += 1000 / 60;
    e.frame(now);
    if (e.phase !== "pick") continue;
    const right = [...e.targets].slice(0, capacity);
    const wrong = Array.from({ length: DOTS }, (_, i) => i).filter((i) => !e.targets.has(i));
    [...right, ...wrong].slice(0, e.count).forEach((d) => e.pick(d, now));
  }
  return e.result();
}

it("adds a dot after a perfect trial and removes one otherwise", () => {
  expect(nextTargets({ targets: 3, found: 3 })).toBe(4);
  expect(nextTargets({ targets: 3, found: 2 })).toBe(2);
  expect(nextTargets({ targets: 1, found: 0 })).toBe(1);
  expect(nextTargets({ targets: MAX_TARGETS, found: MAX_TARGETS })).toBe(MAX_TARGETS);
});

it("hovers around what someone can follow", () => {
  const result = play(4);
  expect(result.best).toBe(4);
  expect(result.trials).toHaveLength(8);
  expect(result.trials.map((t) => t.targets)).toEqual([3, 4, 5, 4, 5, 4, 5, 4]);
});

it("keeps every dot inside and apart, at the same speed, over many seeds", () => {
  for (let seed = 0; seed < 40; seed += 1) {
    const e = new TrackingEngine(config, seed);
    e.resume(0);
    e.frame(PHASE_MS.mark);
    const before = e.dots.map((d) => ({ ...d }));
    // Checked once per seed: an expectation for every dot in every frame is slow.
    let [closest, outside, speedError] = [1, 0, 0];
    for (let now = PHASE_MS.mark; e.phase === "move"; now += 1000 / 60) {
      e.frame(now);
      e.dots.forEach((a, i) => {
        outside = Math.max(outside, RADIUS - a.x, a.x - 1 + RADIUS, RADIUS - a.y, a.y - 1 + RADIUS);
        speedError = Math.max(speedError, Math.abs(Math.hypot(a.vx, a.vy) - 0.2));
        for (const b of e.dots.slice(i + 1)) closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y));
      });
    }
    expect(outside).toBeLessThan(1e-9);
    expect(speedError).toBeLessThan(1e-6);
    expect(closest).toBeGreaterThan(RADIUS * 2);
    // They really moved, all of them.
    e.dots.forEach((d, i) => expect(Math.hypot(d.x - before[i]!.x, d.y - before[i]!.y)).toBeGreaterThan(0));
  }
});

it("moves the same way whatever the frame rate", () => {
  const end = (fps: number) => {
    const e = new TrackingEngine(config, 5);
    e.resume(0);
    e.frame(PHASE_MS.mark);
    for (let i = 1; e.phase === "move"; i += 1) e.frame(PHASE_MS.mark + (i * 1000) / fps);
    return e.dots;
  };
  expect(end(30)).toEqual(end(120));
});

it("lets a pick be taken back, and finds the nearest dot within reach", () => {
  const e = new TrackingEngine(config, 1);
  e.resume(0);
  expect(e.pick(0, 0)).toBe(false);
  e.frame(PHASE_MS.mark);
  e.frame(PHASE_MS.mark + PHASE_MS.move);
  e.pick(0, 0);
  e.pick(0, 0);
  expect(e.picked.size).toBe(0);
  const { x, y } = e.dots[4]!;
  expect(e.nearest(x + 0.01, y, 0.06)).toBe(4);
  expect(e.nearest(5, 5, 0.06)).toBe(-1);
});
