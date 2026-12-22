export type PatternName = "even" | "box" | "custom";

/** Seconds: in, hold, out, hold. */
export type Pattern = readonly [number, number, number, number];

export const PATTERNS: Record<Exclude<PatternName, "custom">, Pattern> = {
  even: [5.5, 0, 5.5, 0],
  box: [4, 4, 4, 4],
};

export interface BreathingConfig {
  name: PatternName;
  custom: Pattern;
  minutes: number;
  sound: boolean;
}

export interface BreathingResult {
  breathedMs: number;
  plannedMs: number;
  breaths: number;
}

export const patternOf = (config: BreathingConfig): Pattern =>
  config.name === "custom" ? config.custom : PATTERNS[config.name];

export const cycleMs = (pattern: Pattern) => pattern.reduce((a, b) => a + b) * 1000;

/** The session ends with a finished breath: the first at or after the chosen time. */
export function sessionMs(config: BreathingConfig): number {
  const cycle = cycleMs(patternOf(config));
  return Math.ceil((config.minutes * 60_000) / cycle - 1e-9) * cycle;
}

export type BreathPhase = "in" | "holdIn" | "out" | "holdOut";
const PHASES: readonly BreathPhase[] = ["in", "holdIn", "out", "holdOut"];

export interface Breath {
  phase: BreathPhase;
  /** 0 empty, 1 full. */
  fullness: number;
  /** Until the next phase. */
  remainingMs: number;
  /** Complete breaths so far. */
  count: number;
}

export function breathAt(pattern: Pattern, elapsedMs: number): Breath {
  const cycle = cycleMs(pattern);
  const count = Math.floor(elapsedMs / cycle + 1e-9);
  let t = Math.max(0, elapsedMs - count * cycle);
  for (let i = 0; i < 4; i += 1) {
    const length = pattern[i]! * 1000;
    if (t < length) {
      const phase = PHASES[i]!;
      // Breath starts and stops gently, so the size follows a cosine.
      const eased = (1 - Math.cos((Math.PI * t) / length)) / 2;
      const fullness = { in: eased, holdIn: 1, out: 1 - eased, holdOut: 0 }[phase];
      return { phase, fullness, remainingMs: length - t, count };
    }
    t -= length;
  }
  return { phase: "in", fullness: 0, remainingMs: pattern[0] * 1000, count };
}

const half = (n: number) => Math.round(n * 2) / 2;
/** Breathing in and out take 2 to 12 s, holds up to 12 s, in half seconds. */
export function clampPattern(pattern: readonly unknown[]): Pattern {
  const [a, b, c, d] = pattern.map((n) => (typeof n === "number" && Number.isFinite(n) ? half(n) : 4));
  const within = (n = 4, min: number) => Math.min(12, Math.max(min, n));
  return [within(a, 2), within(b, 0), within(c, 2), within(d, 0)];
}
