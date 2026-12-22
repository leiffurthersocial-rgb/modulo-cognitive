import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import type { Trial } from "@/lib/trials";
import { summarise, type TrialRunner } from "@/lib/trials";

export interface GoNoGoConfig {
  trials: number;
}

export const NO_GO_SHARE = 0.2;
/** A run opens with this many "go" trials, to build up the habit of responding. */
export const OPENING = 3;
/** The hollow square must be waited out, so the limit is short. */
export const TIMING = { gapMs: [500, 900], limitMs: 800, feedbackMs: 0 } as const;

/** Exactly one in five is "no-go", never two in a row and none at the start. */
export function generateTrials(seed: number, { trials }: GoNoGoConfig): Trial[] {
  const random = createRandom(seed);
  const stops = Math.round(trials * NO_GO_SHARE);
  const goes = trials - stops;
  // Each stop goes in front of a different "go", which keeps them apart.
  const places = new Set(
    shuffle(Array.from({ length: goes - OPENING }, (_, i) => i + OPENING), random).slice(0, stops),
  );
  const list: Trial[] = [];
  for (let i = 0; i < goes; i += 1) {
    if (places.has(i)) list.push({ answer: null, condition: "noGo" });
    list.push({ answer: "go", condition: "go" });
  }
  return list;
}

export interface GoNoGoResult {
  goTotal: number;
  noGoTotal: number;
  /** Responded when holding back was right. */
  commissions: number;
  /** Didn't respond when it was called for. */
  omissions: number;
  medianMs: number | null;
  early: number;
}

export function score(runner: TrialRunner<Trial>): GoNoGoResult {
  const go = runner.records.filter((r) => r.condition === "go");
  const noGo = runner.records.filter((r) => r.condition === "noGo");
  return {
    goTotal: go.length,
    noGoTotal: noGo.length,
    commissions: noGo.filter((r) => !r.correct).length,
    omissions: go.filter((r) => !r.correct).length,
    medianMs: summarise(go, 0).medianMs,
    early: runner.early,
  };
}
