import { createRandom, uniform, type Random } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";

/** Lengths are shares of the field's side; times are in ms. */
export const DOTS = 10;
export const RADIUS = 0.032;
export const MAX_TARGETS = 7;
const SPEED = 0.2;
/** Dots turn away from each other at this distance, so they never touch. */
const APART = RADIUS * 2.6;
/** Fixed steps, so the motion doesn't depend on the screen's frame rate. */
export const STEP_MS = 1000 / 120;
export const PHASE_MS = { mark: 2000, move: 6000, feedback: 1800 } as const;

export interface TrackingConfig {
  targets: number;
  trials: number;
}
export interface TrackingTrial {
  targets: number;
  found: number;
}
export interface TrackingResult {
  /** Most dots followed without losing one, 0 if none. */
  best: number;
  trials: TrackingTrial[];
}

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** One more after a perfect trial, one fewer otherwise. */
export const nextTargets = ({ targets, found }: TrackingTrial) =>
  found === targets ? Math.min(MAX_TARGETS, targets + 1) : Math.max(1, targets - 1);

export class TrackingEngine {
  phase: "mark" | "move" | "pick" | "feedback" | "done" = "mark";
  dots: Dot[] = [];
  /** Indexes of the dots to follow. */
  targets = new Set<number>();
  picked = new Set<number>();
  count: number;
  readonly trials: TrackingTrial[] = [];
  private readonly random: Random;
  private began = 0;
  private stepped = 0;

  constructor(
    readonly config: TrackingConfig,
    seed: number,
  ) {
    this.random = createRandom(seed);
    this.count = config.targets;
  }

  /** Starts, or starts the current trial again from new places. */
  resume(now: number) {
    if (this.phase === "done") return;
    if (this.trials.length >= this.config.trials) {
      this.phase = "done";
      return;
    }
    this.place();
    const order = shuffle(Array.from({ length: DOTS }, (_, i) => i), this.random);
    this.targets = new Set(order.slice(0, this.count));
    this.picked = new Set();
    this.phase = "mark";
    this.began = now;
  }

  private place() {
    this.dots = [];
    while (this.dots.length < DOTS) {
      const [x, y] = [uniform(this.random, RADIUS, 1 - RADIUS), uniform(this.random, RADIUS, 1 - RADIUS)];
      if (this.dots.some((d) => Math.hypot(d.x - x, d.y - y) < APART * 1.4)) continue;
      const angle = uniform(this.random, 0, Math.PI * 2);
      this.dots.push({ x, y, vx: Math.cos(angle) * SPEED, vy: Math.sin(angle) * SPEED });
    }
  }

  /** Returns true if the phase has changed. The dots move on every call. */
  frame(now: number): boolean {
    if (this.phase === "mark" && now - this.began >= PHASE_MS.mark) {
      this.phase = "move";
      this.began = now;
      this.stepped = 0;
      return true;
    }
    if (this.phase === "move") {
      const due = Math.min(PHASE_MS.move, now - this.began);
      for (; this.stepped + STEP_MS <= due; this.stepped += STEP_MS) this.step();
      if (due < PHASE_MS.move) return false;
      this.phase = "pick";
      return true;
    }
    if (this.phase === "feedback" && now - this.began >= PHASE_MS.feedback) {
      if (this.trials.length >= this.config.trials) this.phase = "done";
      else this.resume(now);
      return true;
    }
    return false;
  }

  private step() {
    const dt = STEP_MS / 1000;
    for (const d of this.dots) {
      // A slight wander keeps the paths from being guessed.
      const turn = (this.random() - 0.5) * 0.14;
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      [d.vx, d.vy] = [d.vx * cos - d.vy * sin, d.vx * sin + d.vy * cos];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < RADIUS) d.vx = Math.abs(d.vx);
      if (d.x > 1 - RADIUS) d.vx = -Math.abs(d.vx);
      if (d.y < RADIUS) d.vy = Math.abs(d.vy);
      if (d.y > 1 - RADIUS) d.vy = -Math.abs(d.vy);
    }
    for (let i = 0; i < DOTS; i += 1) {
      for (let j = i + 1; j < DOTS; j += 1) {
        const [a, b] = [this.dots[i]!, this.dots[j]!];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const distance = Math.hypot(dx, dy);
        if (distance >= APART || distance === 0) continue;
        const [nx, ny] = [dx / distance, dy / distance];
        // Like two equal balls: swap the speed along the line between them.
        const along = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (along > 0) {
          a.vx -= along * nx;
          a.vy -= along * ny;
          b.vx += along * nx;
          b.vy += along * ny;
          for (const d of [a, b]) {
            const speed = Math.hypot(d.vx, d.vy) || 1;
            d.vx *= SPEED / speed;
            d.vy *= SPEED / speed;
          }
        }
        const push = (APART - distance) / 2;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
    for (const d of this.dots) {
      d.x = Math.min(1 - RADIUS, Math.max(RADIUS, d.x));
      d.y = Math.min(1 - RADIUS, Math.max(RADIUS, d.y));
    }
  }

  /** Picks a dot, or takes the pick back. The last pick ends the trial. */
  pick(dot: number, now: number): boolean {
    if (this.phase !== "pick" || dot < 0 || dot >= DOTS) return false;
    if (this.picked.has(dot)) {
      this.picked.delete(dot);
      return true;
    }
    this.picked.add(dot);
    if (this.picked.size === this.count) {
      const found = [...this.picked].filter((d) => this.targets.has(d)).length;
      const trial = { targets: this.count, found };
      this.trials.push(trial);
      this.count = nextTargets(trial);
      this.phase = "feedback";
      this.began = now;
    }
    return true;
  }

  /** The dot nearest to a point, if it is within reach. */
  nearest(x: number, y: number, reach: number): number {
    let best = -1;
    let distance = reach;
    this.dots.forEach((d, i) => {
      const away = Math.hypot(d.x - x, d.y - y);
      if (away <= distance) [best, distance] = [i, away];
    });
    return best;
  }

  result(): TrackingResult {
    return {
      best: Math.max(0, ...this.trials.filter((t) => t.found === t.targets).map((t) => t.targets)),
      trials: [...this.trials],
    };
  }
}
