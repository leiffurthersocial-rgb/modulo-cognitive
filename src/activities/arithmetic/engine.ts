import { createRandom, type Random } from "@/lib/random";
import { median } from "@/lib/stats";

export type Operation = "add" | "subtract" | "multiply" | "divide";
export const OPERATIONS: readonly Operation[] = ["add", "subtract", "multiply", "divide"];

export interface ArithmeticConfig {
  operations: Operation[];
  minutes: number;
  /** Where the run begins. */
  level: number;
}

export interface Problem {
  a: number;
  b: number;
  operation: Operation;
  answer: number;
  level: number;
}

export const MAX_LEVEL = 12;
export const FEEDBACK_MS = 1400;

type Ranges = readonly (readonly [aMin: number, aMax: number, bMin: number, bMax: number])[];

/** Level n is entry n - 1. */
const SUMS: Ranges = [
  [2, 9, 2, 9], [11, 29, 2, 9], [11, 49, 3, 9], [11, 49, 11, 29], [21, 69, 14, 39], [34, 99, 25, 69],
  [56, 199, 47, 99], [120, 399, 56, 99], [120, 499, 120, 399], [250, 999, 180, 799], [1000, 2999, 250, 999],
  [1000, 5999, 1000, 3999],
];
const PRODUCTS: Ranges = [
  [2, 5, 2, 5], [2, 9, 2, 6], [3, 9, 3, 9], [11, 15, 2, 5], [12, 29, 3, 6], [13, 49, 3, 9], [21, 99, 4, 9],
  [11, 19, 11, 15], [12, 29, 11, 19], [21, 49, 12, 29], [31, 99, 13, 49], [101, 299, 12, 49],
];

const between = (random: Random, min: number, max: number) => min + Math.floor(random() * (max - min + 1));

/** Subtractions and divisions are built backwards, so answers are whole and positive. */
export function makeProblem(random: Random, operation: Operation, level: number): Problem {
  const multiplies = operation === "multiply" || operation === "divide";
  const [aMin, aMax, bMin, bMax] = (multiplies ? PRODUCTS : SUMS)[level - 1]!;
  const x = between(random, aMin, aMax);
  const y = between(random, bMin, bMax);
  switch (operation) {
    case "add":
      return { a: x, b: y, operation, answer: x + y, level };
    case "subtract":
      return { a: x + y, b: y, operation, answer: x, level };
    case "multiply":
      return { a: x, b: y, operation, answer: x * y, level };
    case "divide":
      return { a: x * y, b: y, operation, answer: x, level };
  }
}

export interface Answered {
  level: number;
  correct: boolean;
  ms: number;
}

/** Up after two right answers in a row at a level, down after a wrong one. */
export function nextLevel(level: number, answered: readonly Answered[]): number {
  const [before, last] = [answered.at(-2), answered.at(-1)];
  if (!last) return level;
  if (!last.correct) return Math.max(1, level - 1);
  return before?.correct && before.level === level ? Math.min(MAX_LEVEL, level + 1) : level;
}

export interface ArithmeticResult {
  /** Median level of the second half of the run, once it has settled. */
  level: number;
  correct: number;
  total: number;
  medianMs: number | null;
}

/** The clock runs only while a problem is waiting for its answer. */
export class ArithmeticEngine {
  phase: "asking" | "feedback" | "done" = "asking";
  problem: Problem;
  entry = "";
  level: number;
  readonly answered: Answered[] = [];
  private readonly random: Random;
  private spent = 0;
  private since: number | null = null;
  private feedbackEnds = 0;

  constructor(
    private readonly config: ArithmeticConfig,
    seed: number,
  ) {
    this.random = createRandom(seed);
    this.level = config.level;
    this.problem = this.draw();
  }

  private draw(): Problem {
    const { operations } = this.config;
    for (;;) {
      const operation = operations[Math.floor(this.random() * operations.length)]!;
      const next = makeProblem(this.random, operation, this.level);
      const old = this.problem as Problem | undefined;
      if (!old || next.a !== old.a || next.b !== old.b || next.operation !== old.operation) return next;
    }
  }

  private get limitMs() {
    return this.config.minutes * 60_000;
  }
  remaining(now: number) {
    return Math.max(0, this.limitMs - this.spent - (this.since === null ? 0 : now - this.since));
  }

  /** Starts, or continues after a pause with a new problem. */
  resume(now: number) {
    if (this.phase === "done") return;
    if (this.answered.length > 0 || this.entry !== "") this.problem = this.draw();
    this.entry = "";
    this.phase = "asking";
    this.since = now;
  }

  /** Drops the time spent on the problem that the pause interrupted. */
  suspend() {
    this.since = null;
  }

  frame(now: number): boolean {
    if (this.phase === "feedback" && now >= this.feedbackEnds) {
      this.ask(now);
      return true;
    }
    if (this.phase === "asking" && this.since !== null && this.remaining(now) <= 0) {
      this.phase = "done";
      return true;
    }
    return false;
  }

  private ask(now: number) {
    this.problem = this.draw();
    this.entry = "";
    this.phase = "asking";
    this.since = now;
  }

  type(digit: string): boolean {
    if (this.phase !== "asking" || this.entry.length >= 7) return false;
    this.entry = this.entry === "0" ? digit : this.entry + digit;
    return true;
  }
  erase(): boolean {
    if (this.phase !== "asking" || this.entry === "") return false;
    this.entry = this.entry.slice(0, -1);
    return true;
  }

  submit(now: number): boolean {
    if (this.phase !== "asking" || this.entry === "" || this.since === null || this.remaining(now) <= 0) return false;
    const ms = now - this.since;
    const correct = Number(this.entry) === this.problem.answer;
    this.spent += ms;
    this.since = null;
    this.answered.push({ level: this.problem.level, correct, ms });
    this.level = nextLevel(this.level, this.answered);
    if (correct) this.ask(now);
    else {
      this.phase = "feedback";
      this.feedbackEnds = now + FEEDBACK_MS;
    }
    return true;
  }

  result(): ArithmeticResult {
    const right = this.answered.filter((a) => a.correct);
    const settled = this.answered.slice(Math.floor(this.answered.length / 2));
    return {
      level: settled.length > 0 ? median(settled.map((a) => a.level)) : this.level,
      correct: right.length,
      total: this.answered.length,
      medianMs: right.length > 0 ? median(right.map((a) => a.ms)) : null,
    };
  }
}
