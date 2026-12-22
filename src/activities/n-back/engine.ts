import { createRandom, type Random } from "@/lib/random";

export const STIMULUS_MS = 500;
export const TRIAL_MS = 3000;
export const SCORED_TRIALS = 20;
export const TARGETS = 6;
export const LURES = 4;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 9;
/** Positions (the ring around the centre) and letters both have eight values. */
export const SYMBOLS = 8;

export type Stream = "position" | "letter";
export type Mode = "position" | "letter" | "dual";

export interface NBackConfig {
  mode: Mode;
  adaptive: boolean;
  level: number;
  scoredTrials: number;
  targets: number;
  lures: number;
}

export const streamsOf = (mode: Mode): Stream[] => (mode === "dual" ? ["position", "letter"] : [mode]);

export const isTarget = (sequence: readonly number[], i: number, n: number) =>
  i >= n && sequence[i] === sequence[i - n];

/** Matches one step too early or too late, without being a target. */
export const isLure = (sequence: readonly number[], i: number, n: number) =>
  !isTarget(sequence, i, n) &&
  ((n > 1 && i >= n - 1 && sequence[i] === sequence[i - n + 1]) ||
    (i >= n + 1 && sequence[i] === sequence[i - n - 1]));

function shuffled<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

/**
 * One stream with exactly `targets` targets and exactly `lures` lures among the
 * trials after the first n. Every other trial is neither.
 */
export function generateStream(
  random: Random,
  n: number,
  { scoredTrials, targets, lures }: Pick<NBackConfig, "scoredTrials" | "targets" | "lures">,
): number[] {
  for (;;) {
    const roles = shuffled(
      Array.from({ length: scoredTrials }, (_, i) =>
        i < targets ? "target" : i < targets + lures ? "lure" : "plain",
      ),
      random,
    );
    const sequence = fill(random, n, roles);
    // A lure can be impossible at its place, for instance when both neighbours
    // equal the target. Draw again rather than let the count drift.
    if (sequence) return sequence;
  }
}

function fill(random: Random, n: number, roles: string[]): number[] | null {
  const sequence: number[] = [];
  for (let i = 0; i < n + roles.length; i += 1) {
    const role = i < n ? "plain" : roles[i - n];
    const target = i >= n ? sequence[i - n] : undefined;
    const near = [
      n > 1 && i >= n - 1 ? sequence[i - n + 1] : undefined,
      i >= n + 1 ? sequence[i - n - 1] : undefined,
    ].filter((s): s is number => s !== undefined && s !== target);
    let options: number[];
    if (role === "target") options = [target!];
    else if (role === "lure") options = near;
    else options = Array.from({ length: SYMBOLS }, (_, s) => s).filter((s) => s !== target && !near.includes(s));
    if (options.length === 0) return null;
    sequence.push(options[Math.floor(random() * options.length)]!);
  }
  return sequence;
}

export type Sequences = Partial<Record<Stream, number[]>>;

export function generateBlock(seed: number, config: NBackConfig): Sequences {
  const random = createRandom(seed);
  return Object.fromEntries(
    streamsOf(config.mode).map((stream) => [stream, generateStream(random, config.level, config)]),
  );
}

export interface StreamScore {
  targets: number;
  hits: number;
  misses: number;
  falseAlarms: number;
  /** Trials that called for no response. */
  others: number;
}

export function scoreStream(sequence: readonly number[], responses: ReadonlySet<number>, n: number): StreamScore {
  const score = { targets: 0, hits: 0, misses: 0, falseAlarms: 0, others: 0 };
  for (let i = 0; i < sequence.length; i += 1) {
    if (isTarget(sequence, i, n)) {
      score.targets += 1;
      if (responses.has(i)) score.hits += 1;
      else score.misses += 1;
    } else {
      score.others += 1;
      if (responses.has(i)) score.falseAlarms += 1;
    }
  }
  return score;
}

/** Up with fewer than 3 errors in every stream, down with more than 5 in any. */
export function nextLevel(level: number, scores: readonly StreamScore[]): number {
  const errors = scores.map((s) => s.misses + s.falseAlarms);
  if (errors.every((e) => e < 3)) return Math.min(MAX_LEVEL, level + 1);
  if (errors.some((e) => e > 5)) return Math.max(MIN_LEVEL, level - 1);
  return level;
}

export interface NBackResult {
  level: number;
  nextLevel: number;
  scores: Partial<Record<Stream, StreamScore>>;
}

/** Follows the block's clock. Trials start at exact multiples of 3 s. */
export class NBackEngine {
  readonly sequences: Sequences;
  readonly streams: Stream[];
  readonly length: number;
  trial = -1;
  lit = false;
  done = false;
  private start = 0;
  private onset = 0;
  private readonly responses: Record<Stream, Set<number>> = { position: new Set(), letter: new Set() };

  constructor(
    readonly config: NBackConfig,
    seed: number,
  ) {
    this.sequences = generateBlock(seed, config);
    this.streams = streamsOf(config.mode);
    this.length = config.level + config.scoredTrials;
  }

  begin(now: number) {
    this.start = now;
  }

  /** When trial i is due. Sound is scheduled against this. */
  dueAt(i: number) {
    return this.start + i * TRIAL_MS;
  }

  /** Returns true if the picture has changed. */
  frame(now: number): boolean {
    if (this.done) return false;
    const next = this.trial + 1;
    if (now >= this.dueAt(next)) {
      this.trial = next;
      this.onset = now;
      this.done = next >= this.length;
      this.lit = !this.done;
      return true;
    }
    if (this.lit && now - this.onset >= STIMULUS_MS) {
      this.lit = false;
      return true;
    }
    return false;
  }

  /** Returns true if this is the trial's first response in that stream. */
  respond(stream: Stream): boolean {
    if (this.trial < 0 || this.done || !this.streams.includes(stream)) return false;
    if (this.responses[stream].has(this.trial)) return false;
    this.responses[stream].add(this.trial);
    return true;
  }

  responded(stream: Stream) {
    return this.responses[stream].has(this.trial);
  }

  /** What the trial called for and what happened, for feedback in practice. */
  verdict(stream: Stream, trial: number): "hit" | "miss" | "falseAlarm" | "rejection" {
    const target = isTarget(this.sequences[stream]!, trial, this.config.level);
    const answered = this.responses[stream].has(trial);
    if (target) return answered ? "hit" : "miss";
    return answered ? "falseAlarm" : "rejection";
  }

  result(): NBackResult {
    const { level } = this.config;
    const scores = Object.fromEntries(
      this.streams.map((s) => [s, scoreStream(this.sequences[s]!, this.responses[s], level)]),
    ) as NBackResult["scores"];
    return {
      level,
      nextLevel: this.config.adaptive ? nextLevel(level, Object.values(scores)) : level,
      scores,
    };
  }
}
