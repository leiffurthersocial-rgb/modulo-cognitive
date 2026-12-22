import { createRandom, uniform } from "@/lib/random";
import { median, quantile } from "@/lib/stats";

export const MIN_WAIT_MS = 1500;
export const MAX_WAIT_MS = 4000;
/** Faster than anyone can see and respond, so it was a guess. */
export const ANTICIPATION_MS = 100;
export const TIMEOUT_MS = 2000;
export const FEEDBACK_MS = 900;
/** After this many trials in a row without a response, nobody is there. */
export const MISSES_BEFORE_PAUSE = 3;

export interface ReactionConfig {
  trials: number;
}

export type Outcome =
  | { kind: "hit"; ms: number }
  | { kind: "early" }
  | { kind: "anticipation"; ms: number }
  | { kind: "miss" };

export type ReactionPhase = "idle" | "waiting" | "lit" | "feedback" | "done";

export interface ReactionResult {
  /** Valid times in the order they happened, in ms. */
  times: number[];
  medianMs: number;
  /** Quartiles: the middle half of the times lies between them. */
  q1Ms: number;
  q3Ms: number;
  /** Before the square filled, or within 100 ms of it. */
  falseStarts: number;
  misses: number;
}

export function summarise(times: number[], falseStarts: number, misses: number): ReactionResult {
  return {
    times,
    medianMs: median(times),
    q1Ms: quantile(times, 0.25),
    q3Ms: quantile(times, 0.75),
    falseStarts,
    misses,
  };
}

/**
 * The task without a screen. All times come in from outside, on one clock:
 * frame timestamps for `frame`, event timestamps for `respond`.
 *
 * A trial that ends in a false start or a miss is counted and then repeated, so
 * a finished run always holds exactly `trials` valid times.
 */
export class ReactionEngine {
  phase: ReactionPhase = "idle";
  outcome: Outcome | null = null;
  readonly times: number[] = [];
  falseStarts = 0;
  misses = 0;
  missesInRow = 0;

  private readonly random;
  private until = 0;
  private onset = 0;

  constructor(
    private readonly config: ReactionConfig,
    seed: number,
  ) {
    this.random = createRandom(seed);
  }

  /** Starts the next trial, on the first go and after every pause. */
  resume(now: number) {
    if (this.phase === "done") return;
    this.missesInRow = 0;
    this.beginWait(now);
  }

  /** Drops the trial in progress without counting it. */
  suspend() {
    if (this.phase === "done") return;
    this.phase = "idle";
    this.outcome = null;
  }

  /** Call once per display frame. Returns true if the picture has changed. */
  frame(frameTime: number): boolean {
    if (this.phase === "waiting" && frameTime >= this.until) {
      this.phase = "lit";
      this.onset = frameTime;
      return true;
    }
    if (this.phase === "lit" && frameTime - this.onset >= TIMEOUT_MS) {
      this.misses += 1;
      this.missesInRow += 1;
      this.finishTrial({ kind: "miss" }, frameTime);
      return true;
    }
    if (this.phase === "feedback" && frameTime >= this.until) {
      if (this.times.length >= this.config.trials) this.phase = "done";
      else this.beginWait(frameTime);
      return true;
    }
    return false;
  }

  /** Returns true if the response counted for anything. */
  respond(eventTime: number): boolean {
    if (this.phase === "waiting") {
      this.falseStarts += 1;
      this.missesInRow = 0;
      this.finishTrial({ kind: "early" }, eventTime);
      return true;
    }
    if (this.phase === "lit") {
      const ms = eventTime - this.onset;
      this.missesInRow = 0;
      if (ms < ANTICIPATION_MS) {
        this.falseStarts += 1;
        // An input can predate the frame it was handled after.
        this.finishTrial(ms < 0 ? { kind: "early" } : { kind: "anticipation", ms }, eventTime);
      } else {
        this.times.push(ms);
        this.finishTrial({ kind: "hit", ms }, eventTime);
      }
      return true;
    }
    return false;
  }

  result(): ReactionResult {
    return summarise([...this.times], this.falseStarts, this.misses);
  }

  private beginWait(now: number) {
    this.phase = "waiting";
    this.outcome = null;
    this.until = now + uniform(this.random, MIN_WAIT_MS, MAX_WAIT_MS);
  }

  private finishTrial(outcome: Outcome, now: number) {
    this.phase = "feedback";
    this.outcome = outcome;
    this.until = now + FEEDBACK_MS;
  }
}
