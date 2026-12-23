import { createRandom, type Random } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";

export type Pair = readonly [cue: string, word: string];

export interface PairsConfig {
  pairs: number;
  /** Pairs from the last run, asked for again before the new ones. */
  review: readonly Pair[];
}
export const COUNTS = [6, 8, 12] as const;
export const STUDY_MS = 5000;
/** A pair that isn't recalled comes back at most this many times in all. */
export const MOST_TRIES = 3;

export function makePairs(random: Random, bank: readonly string[], count: number, avoid: readonly Pair[]): Pair[] {
  const used = new Set(avoid.flat());
  const drawn = shuffle(bank.filter((w) => !used.has(w)), random);
  return Array.from({ length: count }, (_, i) => [drawn[i * 2]!, drawn[i * 2 + 1]!] as const);
}

const clean = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

/** At most one letter added, missing, changed, or swapped with the next. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [restA, restB] = [a.slice(i), b.slice(i)];
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA.length > 1 && restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** This is a test of memory, not spelling, so one slip is let through. */
export function isRight(entry: string, word: string): boolean {
  const typed = clean(entry);
  return typed === word || (typed.length > 2 && oneSlip(typed, word));
}

interface Asked {
  pair: Pair;
  tries: number;
}

export interface PairsResult {
  /** Kept so the next run can ask for them again. */
  pairs: readonly Pair[];
  /** New pairs recalled at the first try. */
  first: number;
  /** New pairs recalled by the end. */
  learned: number;
  /** Null if there was nothing to review. */
  review: { right: number; total: number } | null;
}

export class PairsEngine {
  phase: "review" | "study" | "recall" | "done";
  /** True while a wrong answer's correction is shown. */
  correcting = false;
  readonly pairs: Pair[];
  /** The pair being studied. */
  studied = 0;
  private queue: Asked[];
  private until = 0;
  private reviewRight = 0;
  private first = 0;
  private learned = 0;
  private readonly random: Random;

  constructor(
    readonly config: PairsConfig,
    bank: readonly string[],
    seed: number,
  ) {
    this.random = createRandom(seed);
    this.pairs = makePairs(this.random, bank, config.pairs, config.review);
    this.queue = this.ask(config.review);
    this.phase = this.queue.length > 0 ? "review" : "study";
  }

  private ask(pairs: readonly Pair[]): Asked[] {
    return shuffle([...pairs], this.random).map((pair) => ({ pair, tries: 0 }));
  }

  /** The pair to look at or to recall. */
  get current(): Pair {
    return this.phase === "study" ? this.pairs[this.studied]! : (this.queue[0]?.pair ?? this.pairs[0]!);
  }
  /** Pairs still to be recalled in this part. */
  get left() {
    return this.queue.length;
  }

  /** Starts, or shows the pair that was on when the run was paused for its full time. */
  resume(now: number) {
    this.until = now + STUDY_MS;
  }

  frame(now: number): boolean {
    if (this.phase !== "study" || now < this.until) return false;
    this.studied += 1;
    this.until = now + STUDY_MS;
    if (this.studied >= this.pairs.length) {
      this.phase = "recall";
      this.queue = this.ask(this.pairs);
      // Not straight from the page to the answer: the pair just seen comes last.
      const last = this.pairs.at(-1);
      this.queue.sort((a, b) => Number(a.pair === last) - Number(b.pair === last));
    }
    return true;
  }

  /** Null if no answer was wanted. An empty entry means "I don't know". */
  answer(entry: string, now: number): boolean | null {
    if (this.correcting || (this.phase !== "review" && this.phase !== "recall")) return null;
    const asked = this.queue[0]!;
    asked.tries += 1;
    const right = isRight(entry, asked.pair[1]);
    if (!right) {
      this.correcting = true;
      return false;
    }
    if (this.phase === "review") this.reviewRight += 1;
    else {
      this.learned += 1;
      if (asked.tries === 1) this.first += 1;
    }
    this.queue.shift();
    this.moveOn(now);
    return true;
  }

  /** Leaves a correction. */
  next(now: number): boolean {
    if (!this.correcting) return false;
    this.correcting = false;
    const asked = this.queue.shift()!;
    if (this.phase === "recall" && asked.tries < MOST_TRIES) this.queue.push(asked);
    this.moveOn(now);
    return true;
  }

  private moveOn(now: number) {
    if (this.queue.length > 0) return;
    this.phase = this.phase === "review" ? "study" : "done";
    this.until = now + STUDY_MS;
  }

  result(): PairsResult {
    const { review } = this.config;
    return {
      pairs: this.pairs,
      first: this.first,
      learned: this.learned,
      review: review.length > 0 ? { right: this.reviewRight, total: review.length } : null,
    };
  }
}
