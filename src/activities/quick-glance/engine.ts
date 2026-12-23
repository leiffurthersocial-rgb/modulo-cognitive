import { stepLevel } from "@/lib/levels";
import { createRandom, uniform, type Random } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import { median } from "@/lib/stats";

export interface GlanceConfig {
  /** Hollow squares fill the other places. */
  clutter: boolean;
  trials: number;
  /** Where to start in TIMES_MS, counting from 1. */
  level: number;
}

/** How long the picture is meant to stay, from the easiest level to the hardest. */
export const TIMES_MS = [500, 400, 320, 250, 200, 167, 133, 100, 83, 67, 50, 33, 17] as const;
export const FIRST_LEVEL = 3;

export const CENTRES = ["square", "diamond"] as const;
export type Centre = (typeof CENTRES)[number];
export const DIRECTIONS = 8;
export const RINGS = 3;

export interface GlanceTrial {
  centre: Centre;
  /** 0 is up, then clockwise. */
  direction: number;
  ring: number;
}

/** Each direction and each centre equally often, as far as the number allows. */
export function generateTrials(seed: number, trials: number): GlanceTrial[] {
  const random = createRandom(seed);
  const cycle = <T>(values: readonly T[]) => shuffle(Array.from({ length: trials }, (_, i) => values[i % values.length]!), random);
  const centres = cycle(CENTRES);
  const directions = cycle(Array.from({ length: DIRECTIONS }, (_, i) => i));
  const rings = cycle(Array.from({ length: RINGS }, (_, i) => i));
  return centres.map((centre, i) => ({ centre, direction: directions[i]!, ring: rings[i]! }));
}

export interface GlanceRecord {
  level: number;
  /** How long the picture really stayed, from the frame it appeared in to the one it went in. */
  shownMs: number;
  centreRight: boolean;
  placeRight: boolean;
  correct: boolean;
}

export interface GlanceResult {
  /** Median time shown over the second half of the run, once it has settled. */
  thresholdMs: number;
  centreRight: number;
  placeRight: number;
  total: number;
}

const WAIT_MS = [700, 1200] as const;
const MASK_MS = 250;

export class GlanceEngine {
  phase: "wait" | "show" | "mask" | "centre" | "place" | "feedback" | "done" = "wait";
  readonly trials: GlanceTrial[];
  readonly records: GlanceRecord[] = [];
  level: number;
  private until = 0;
  private onset = 0;
  private shownMs = 0;
  private lastFrame = 0;
  private answer: Centre | null = null;
  private readonly random: Random;

  constructor(
    readonly config: GlanceConfig,
    private readonly feedbackMs: number,
    seed: number,
  ) {
    this.trials = generateTrials(seed, config.trials);
    this.random = createRandom(seed + 1);
    this.level = config.level;
  }

  get index() {
    return this.records.length - (this.phase === "feedback" ? 1 : 0);
  }
  get trial(): GlanceTrial {
    return this.trials[Math.min(this.index, this.trials.length - 1)]!;
  }

  /** Starts, or starts the current trial again after a pause. */
  resume(now: number) {
    if (this.phase === "done") return;
    if (this.records.length >= this.trials.length) this.phase = "done";
    else this.wait(now);
  }

  private wait(now: number) {
    this.phase = "wait";
    this.answer = null;
    this.lastFrame = now;
    this.until = now + uniform(this.random, ...WAIT_MS);
  }

  /** Call with every frame's own time. Returns true if the picture has changed. */
  frame(now: number): boolean {
    const interval = Math.min(now - this.lastFrame, 40);
    this.lastFrame = now;
    if (this.phase === "wait" && now >= this.until) {
      this.phase = "show";
      this.onset = now;
      return true;
    }
    // A screen can only change on a frame, so take the one nearest to the time meant.
    if (this.phase === "show" && now - this.onset >= TIMES_MS[this.level - 1]! - interval / 2) {
      this.phase = "mask";
      this.shownMs = now - this.onset;
      this.until = now + MASK_MS;
      return true;
    }
    if (this.phase === "mask" && now >= this.until) {
      this.phase = "centre";
      return true;
    }
    if (this.phase === "feedback" && now >= this.until) {
      this.resume(now);
      return true;
    }
    return false;
  }

  chooseCentre(centre: Centre): boolean {
    if (this.phase !== "centre") return false;
    this.answer = centre;
    this.phase = "place";
    return true;
  }

  choosePlace(direction: number, now: number): boolean {
    if (this.phase !== "place") return false;
    const { trial } = this;
    const centreRight = this.answer === trial.centre;
    const placeRight = direction === trial.direction;
    this.records.push({ level: this.level, shownMs: this.shownMs, centreRight, placeRight, correct: centreRight && placeRight });
    this.level = stepLevel(this.level, this.records, TIMES_MS.length);
    this.phase = "feedback";
    this.until = now + this.feedbackMs;
    return true;
  }

  result(): GlanceResult {
    const settled = this.records.slice(Math.floor(this.records.length / 2));
    return {
      thresholdMs: median(settled.map((r) => r.shownMs)),
      centreRight: this.records.filter((r) => r.centreRight).length,
      placeRight: this.records.filter((r) => r.placeRight).length,
      total: this.records.length,
    };
  }
}

/** Two levels easier than where the last run settled. */
export function startLevel(lastMs: number | undefined): number {
  if (lastMs === undefined) return FIRST_LEVEL;
  const reached = TIMES_MS.findIndex((t) => t <= lastMs * 1.1);
  return Math.max(1, (reached < 0 ? TIMES_MS.length : reached + 1) - 2);
}
