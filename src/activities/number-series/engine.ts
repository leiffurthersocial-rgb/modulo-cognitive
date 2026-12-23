import { stepLevel, type Answered } from "@/lib/levels";
import { createRandom, type Random } from "@/lib/random";
import { median } from "@/lib/stats";

export interface SeriesConfig {
  problems: number;
  level: number;
}

export type Rule =
  | { kind: "add"; by: number }
  | { kind: "subtract"; by: number }
  | { kind: "times"; by: number }
  | { kind: "growing"; by: number }
  | { kind: "alternate"; up: number; down: number }
  | { kind: "timesPlus"; by: number; plus: number }
  | { kind: "woven"; first: number; second: number }
  | { kind: "sum" }
  | { kind: "doubling" }
  | { kind: "timesMinus"; by: number; minus: number };

export interface Series {
  terms: number[];
  answer: number;
  rule: Rule;
  level: number;
}

const SHOWN = 6;

function build(first: number, step: (terms: number[], i: number) => number, shown = SHOWN): number[] {
  const terms = [first];
  while (terms.length <= shown) terms.push(step(terms, terms.length));
  return terms;
}

type Maker = (pick: (low: number, high: number) => number) => { all: number[]; rule: Rule };

/** One kind of rule per level, in rough order of difficulty. */
const MAKERS: readonly Maker[] = [
  (pick) => {
    const by = pick(2, 9);
    return { all: build(pick(1, 20), (t) => t.at(-1)! + by), rule: { kind: "add", by } };
  },
  (pick) => {
    const by = pick(3, 12);
    return { all: build(by * SHOWN + pick(1, 30), (t) => t.at(-1)! - by), rule: { kind: "subtract", by } };
  },
  (pick) => {
    const by = pick(2, 3);
    return { all: build(pick(1, 5), (t) => t.at(-1)! * by), rule: { kind: "times", by } };
  },
  (pick) => {
    const [by, start] = [pick(1, 4), pick(1, 6)];
    return { all: build(pick(1, 15), (t, i) => t.at(-1)! + start + (i - 1) * by), rule: { kind: "growing", by } };
  },
  (pick) => {
    const down = pick(1, 6);
    const up = down + pick(2, 7);
    return { all: build(pick(3, 20), (t, i) => t.at(-1)! + (i % 2 ? up : -down)), rule: { kind: "alternate", up, down } };
  },
  (pick) => {
    const plus = pick(1, 5);
    return { all: build(pick(1, 6), (t) => t.at(-1)! * 2 + plus), rule: { kind: "timesPlus", by: 2, plus } };
  },
  (pick) => {
    const first = pick(2, 7);
    const second = -pick(1, 5);
    const start = [pick(1, 12), pick(25, 50)];
    const all = Array.from({ length: SHOWN + 1 }, (_, i) => start[i % 2]! + Math.floor(i / 2) * (i % 2 ? second : first));
    return { all, rule: { kind: "woven", first, second } };
  },
  (pick) => {
    const second = pick(2, 9);
    return { all: build(pick(1, 6), (t, i) => (i === 1 ? second : t[i - 1]! + t[i - 2]!)), rule: { kind: "sum" } };
  },
  (pick) => {
    const start = pick(1, 4);
    return { all: build(pick(2, 20), (t, i) => t.at(-1)! + start * 2 ** (i - 1)), rule: { kind: "doubling" } };
  },
  (pick) => {
    const minus = pick(1, 4);
    return { all: build(pick(minus + 1, 8), (t, i) => (i % 2 ? t.at(-1)! * 2 : t.at(-1)! - minus)), rule: { kind: "timesMinus", by: 2, minus } };
  },
];
export const MAX_LEVEL = MAKERS.length;

/**
 * What the simplest rules say comes next, for every one of them that fits all
 * the terms shown. A series is only used if they agree with its answer.
 */
export function predictions(t: readonly number[]): number[] {
  const last = t.at(-1)!;
  const found: number[] = [];
  const from = (start: number, ok: (i: number) => boolean) => t.slice(start).every((_, k) => ok(k + start));
  const gaps = t.slice(1).map((v, i) => v - t[i]!);
  const bends = gaps.slice(1).map((v, i) => v - gaps[i]!);
  const same = (list: readonly number[]) => list.every((v) => v === list[0]);
  if (same(gaps)) found.push(last + gaps[0]!);
  if (same(bends)) found.push(last + gaps.at(-1)! + bends[0]!);
  if (t[0] !== 0 && from(1, (i) => t[i]! * t[0]! === t[i - 1]! * t[1]!)) found.push((last * t[1]!) / t[0]!);
  if (gaps[0] !== 0 && gaps.slice(1).every((g, i) => g * gaps[0]! === gaps[i]! * gaps[1]!)) {
    found.push(last + (gaps.at(-1)! * gaps[1]!) / gaps[0]!);
  }
  if (from(2, (i) => t[i] === t[i - 1]! + t[i - 2]!)) found.push(last + t.at(-2)!);
  if (gaps.every((g, i) => i < 2 || g === gaps[i - 2])) found.push(last + gaps.at(-2)!);
  const turns = (offset: number) => t.filter((_, i) => i % 2 === offset);
  const steps = [0, 1].map((o) => turns(o).slice(1).map((v, i) => v - turns(o)[i]!));
  if (steps.every(same)) found.push(t.at(-2)! + steps[(t.length - 2) % 2]![0]!);
  return found;
}

export function makeSeries(random: Random, level: number): Series {
  const pick = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
  for (;;) {
    const { all, rule } = MAKERS[level - 1]!(pick);
    const [terms, answer] = [all.slice(0, -1), all.at(-1)!];
    // Nothing negative, since the keypad has no sign, and nothing that stands still.
    if (all.some((n) => n < 0 || n > 9999) || new Set(terms).size < 4) continue;
    if (predictions(terms).every((p) => p === answer)) return { terms, answer, rule, level };
  }
}

export interface SeriesResult {
  /** Median level of the second half of the run, once it has settled. */
  level: number;
  correct: number;
  total: number;
  medianMs: number | null;
}

/** Has no time limit: working out the rule is the task. */
export class SeriesEngine {
  phase: "asking" | "feedback" | "done" = "asking";
  series: Series;
  entry = "";
  level: number;
  readonly answered: (Answered & { ms: number })[] = [];
  private readonly random: Random;
  /** Time spent on this problem before the last pause. */
  private spent = 0;
  private since: number | null = null;

  constructor(
    readonly config: SeriesConfig,
    seed: number,
  ) {
    this.random = createRandom(seed);
    this.level = config.level;
    this.series = makeSeries(this.random, this.level);
  }

  resume(now: number) {
    this.since = now;
  }
  suspend(now: number) {
    if (this.since !== null) this.spent += now - this.since;
    this.since = null;
  }

  type(digit: string): boolean {
    if (this.phase !== "asking" || this.entry.length >= 5) return false;
    this.entry = this.entry === "0" ? digit : this.entry + digit;
    return true;
  }
  erase(): boolean {
    if (this.phase !== "asking" || this.entry === "") return false;
    this.entry = this.entry.slice(0, -1);
    return true;
  }

  /** Checks the answer or, once the rule has been shown, goes on. */
  submit(now: number): boolean {
    if (this.phase === "feedback") {
      this.next(now);
      return true;
    }
    if (this.phase !== "asking" || this.entry === "") return false;
    this.record(Number(this.entry) === this.series.answer, now);
    return true;
  }
  giveUp(now: number): boolean {
    if (this.phase !== "asking") return false;
    this.entry = "";
    this.record(false, now);
    return true;
  }

  private record(correct: boolean, now: number) {
    this.answered.push({ level: this.series.level, correct, ms: this.spent + (this.since === null ? 0 : now - this.since) });
    this.level = stepLevel(this.level, this.answered, MAX_LEVEL);
    if (correct) this.next(now);
    else this.phase = "feedback";
  }

  private next(now: number) {
    if (this.answered.length >= this.config.problems) {
      this.phase = "done";
      return;
    }
    const old = this.series.terms.join();
    do this.series = makeSeries(this.random, this.level);
    while (this.series.terms.join() === old);
    this.entry = "";
    this.spent = 0;
    this.since = now;
    this.phase = "asking";
  }

  result(): SeriesResult {
    const right = this.answered.filter((a) => a.correct);
    return {
      level: median(this.answered.slice(Math.floor(this.answered.length / 2)).map((a) => a.level)),
      correct: right.length,
      total: this.answered.length,
      medianMs: right.length > 0 ? median(right.map((a) => a.ms)) : null,
    };
  }
}
