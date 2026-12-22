import { createRandom, type Random } from "./random";

export interface SpanConfig {
  backward: boolean;
  /** Length of the first sequence. */
  start: number;
  trials: number;
}

export interface SpanTrial {
  length: number;
  correct: boolean;
}

export interface SpanResult {
  /** Longest sequence repeated without a mistake, 0 if none. */
  best: number;
  trials: SpanTrial[];
}

export interface SpanTiming {
  leadMs: number;
  onMs: number;
  offMs: number;
  feedbackMs: number;
}

export const SHORTEST = 2;
export const LONGEST = 20;

/** One longer after a right answer, one shorter after two wrong ones in a row. */
export function nextLength(length: number, trials: readonly SpanTrial[]): number {
  const [before, last] = [trials.at(-2), trials.at(-1)];
  if (last?.correct) return Math.min(LONGEST, length + 1);
  // Two at this length: a miss just before the length last changed doesn't count.
  const twice = before && !before.correct && before.length === length;
  return last && twice ? Math.max(SHORTEST, length - 1) : length;
}

/** Shows a sequence, then takes the answer item by item. */
export class SpanEngine {
  phase: "lead" | "show" | "recall" | "feedback" | "done" = "lead";
  sequence: number[] = [];
  entry: number[] = [];
  /** The item on screen, or null between items. */
  shown: number | null = null;
  readonly trials: SpanTrial[] = [];
  length: number;
  private began = 0;
  private readonly random: Random;

  constructor(
    readonly config: SpanConfig,
    private readonly timing: SpanTiming,
    private readonly generate: (random: Random, length: number) => number[],
    seed: number,
  ) {
    this.random = createRandom(seed);
    this.length = config.start;
  }

  get expected() {
    return this.config.backward ? [...this.sequence].reverse() : this.sequence;
  }

  /** Starts, or starts the current trial again with a new sequence. */
  resume(now: number) {
    if (this.phase === "done") return;
    if (this.phase === "feedback") this.advance();
    if (this.trials.length >= this.config.trials) {
      this.phase = "done";
      return;
    }
    this.sequence = this.generate(this.random, this.length);
    this.entry = [];
    this.shown = null;
    this.phase = "lead";
    this.began = now;
  }

  /** Returns true if the picture has changed. */
  frame(now: number): boolean {
    const { leadMs, onMs, offMs, feedbackMs } = this.timing;
    if (this.phase === "lead" || this.phase === "show") {
      const t = now - this.began - leadMs;
      if (t < 0) return false;
      const i = Math.floor(t / (onMs + offMs));
      const before = this.shown;
      const phase = this.phase;
      if (i >= this.sequence.length) {
        this.phase = "recall";
        this.shown = null;
        return true;
      }
      this.phase = "show";
      this.shown = t % (onMs + offMs) < onMs ? this.sequence[i]! : null;
      return this.shown !== before || this.phase !== phase;
    }
    if (this.phase === "feedback" && now - this.began >= feedbackMs) {
      this.resume(now);
      return true;
    }
    return false;
  }

  /** Returns true if the item was taken. */
  enter(item: number, now: number): boolean {
    if (this.phase !== "recall") return false;
    this.entry.push(item);
    if (this.entry.length === this.sequence.length) {
      const correct = this.expected.every((s, i) => s === this.entry[i]);
      this.trials.push({ length: this.length, correct });
      this.phase = "feedback";
      this.began = now;
    }
    return true;
  }

  erase(): boolean {
    if (this.phase !== "recall" || this.entry.length === 0) return false;
    this.entry.pop();
    return true;
  }

  private advance() {
    this.length = nextLength(this.length, this.trials);
  }

  result(): SpanResult {
    return {
      best: Math.max(0, ...this.trials.filter((t) => t.correct).map((t) => t.length)),
      trials: [...this.trials],
    };
  }
}

/** Starts near the usual level, so few trials are spent on easy ones. */
export function startLength(bests: readonly number[], fallback: number): number {
  const last = bests.slice(-3);
  if (last.length === 0) return fallback;
  return Math.max(SHORTEST, Math.min(LONGEST, Math.round(last.reduce((a, b) => a + b) / last.length) - 1));
}
