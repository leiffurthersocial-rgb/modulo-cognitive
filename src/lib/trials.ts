import { createRandom, uniform, type Random } from "./random";
import { median, quantile } from "./stats";

/** Responses faster than this can't be reactions to what was shown. */
export const ANTICIPATION_MS = 100;
/** Misses in a row after which the shell pauses: nobody is there. */
export const MISSES_BEFORE_PAUSE = 4;

export interface Trial {
  /** The action that is right, or null if the right thing is to do nothing. */
  answer: string | null;
  /** Conditions are compared with one another in the results. */
  condition: string;
}

export interface TrialTiming {
  /** The blank interval before each stimulus is drawn evenly from this range. */
  gapMs: readonly [number, number];
  /** How long a response is waited for. */
  limitMs: number;
  /** How long the verdict stays. 0 for none. */
  feedbackMs: number;
}

export interface TrialRecord {
  index: number;
  condition: string;
  /** Null if there was no response. */
  response: string | null;
  ms: number | null;
  correct: boolean;
}

/**
 * Runs trials one after another. A response during the gap, or under 100 ms
 * after onset, is counted as early and the same trial starts over, so the
 * number of valid trials is always the number planned.
 */
export class TrialRunner<T extends Trial> {
  phase: "idle" | "gap" | "open" | "feedback" | "done" = "idle";
  readonly records: TrialRecord[] = [];
  early = 0;
  missesInRow = 0;
  private until = 0;
  private onset = 0;
  private readonly random: Random;

  constructor(
    readonly trials: readonly T[],
    private readonly timing: TrialTiming,
    seed: number,
  ) {
    this.random = createRandom(seed);
  }

  get index() {
    return this.records.length - (this.phase === "feedback" ? 1 : 0);
  }
  get trial(): T | undefined {
    return this.trials[this.index];
  }
  get last(): TrialRecord | undefined {
    return this.records.at(-1);
  }

  /** Starts, or starts again after a pause: the trial that was on is repeated. */
  resume(now: number) {
    if (this.phase === "done") return;
    this.missesInRow = 0;
    this.openGap(now);
  }

  private openGap(now: number) {
    this.phase = "gap";
    this.until = now + uniform(this.random, this.timing.gapMs[0], this.timing.gapMs[1]);
  }

  /** Call with each frame's own time. Returns true if the picture has changed. */
  frame(now: number): boolean {
    if (this.phase === "gap" && now >= this.until) {
      this.phase = "open";
      this.onset = now;
      return true;
    }
    if (this.phase === "open" && now - this.onset >= this.timing.limitMs) {
      this.record(null, null, now);
      return true;
    }
    if (this.phase === "feedback" && now >= this.until) {
      this.next(now);
      return true;
    }
    return false;
  }

  /** Returns true if the picture has changed. */
  respond(action: string, time: number): boolean {
    if (this.phase === "gap" || (this.phase === "open" && time - this.onset < ANTICIPATION_MS)) {
      this.early += 1;
      this.openGap(Math.max(time, this.onset));
      return true;
    }
    if (this.phase !== "open") return false;
    // The limit may have passed without a frame to notice it.
    if (time - this.onset >= this.timing.limitMs) this.record(null, null, time);
    else this.record(action, time - this.onset, time);
    return true;
  }

  private record(response: string | null, ms: number | null, now: number) {
    const { index } = this;
    const { answer, condition } = this.trials[index]!;
    this.records.push({ index, condition, response, ms, correct: response === answer });
    this.missesInRow = response === null && answer !== null ? this.missesInRow + 1 : 0;
    if (this.timing.feedbackMs > 0) {
      this.phase = "feedback";
      this.until = now + this.timing.feedbackMs;
    } else this.next(now);
  }

  private next(now: number) {
    if (this.records.length >= this.trials.length) this.phase = "done";
    else this.openGap(now);
  }
}

export interface ConditionScore {
  /** Median time of correct responses. Null if there were too few. */
  medianMs: number | null;
  correct: number;
  total: number;
}

export interface TrialSummary {
  medianMs: number | null;
  q1Ms: number | null;
  q3Ms: number | null;
  correct: number;
  total: number;
  misses: number;
  early: number;
}

const times = (records: readonly TrialRecord[]) =>
  records.filter((r) => r.correct && r.ms !== null).map((r) => r.ms!);

export function summarise(records: readonly TrialRecord[], early: number): TrialSummary {
  const ms = times(records);
  const some = ms.length > 0;
  return {
    medianMs: some ? median(ms) : null,
    q1Ms: some ? quantile(ms, 0.25) : null,
    q3Ms: some ? quantile(ms, 0.75) : null,
    correct: records.filter((r) => r.correct).length,
    total: records.length,
    misses: records.filter((r) => r.response === null && !r.correct).length,
    early,
  };
}

/** A median of fewer correct answers than this says nothing worth reporting. */
export const FEWEST_FOR_MEDIAN = 5;

export function scoreCondition(records: readonly TrialRecord[], condition: string): ConditionScore {
  const own = records.filter((r) => r.condition === condition);
  const ms = times(own);
  return {
    medianMs: ms.length >= FEWEST_FOR_MEDIAN ? median(ms) : null,
    correct: own.filter((r) => r.correct).length,
    total: own.length,
  };
}

export interface CostResult {
  easy: ConditionScore;
  hard: ConditionScore;
  /** How much slower the hard condition was. Null if either has no median. */
  costMs: number | null;
  misses: number;
  early: number;
}

export function costOf(runner: TrialRunner<Trial>, easy: string, hard: string): CostResult {
  const a = scoreCondition(runner.records, easy);
  const b = scoreCondition(runner.records, hard);
  return {
    easy: a,
    hard: b,
    costMs: a.medianMs === null || b.medianMs === null ? null : b.medianMs - a.medianMs,
    misses: runner.records.filter((r) => r.response === null).length,
    early: runner.early,
  };
}
