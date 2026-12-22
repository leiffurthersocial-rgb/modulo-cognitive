import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import type { Trial } from "@/lib/trials";

export interface StroopConfig {
  /** A multiple of 8, so that every colour comes up equally often. */
  trials: number;
}

export interface StroopTrial extends Trial {
  /** Indexes into the palette's four colours. */
  word: number;
  ink: number;
}

/** Response slots from left to right, one per colour. */
export const SLOTS = ["first", "second", "third", "fourth"] as const;
export const TIMING = { gapMs: [500, 800], limitMs: 3000, feedbackMs: 0 } as const;

/**
 * Half the words agree with their ink and half don't. Every ink is equally
 * common in both halves, and no ink comes twice in a row.
 */
export function generateTrials(seed: number, { trials }: StroopConfig): StroopTrial[] {
  const random = createRandom(seed);
  const make = (word: number, ink: number): StroopTrial => ({
    word,
    ink,
    answer: SLOTS[ink]!,
    condition: word === ink ? "congruent" : "incongruent",
  });
  const list = Array.from({ length: trials / 2 }, (_, i) => {
    const ink = i % 4;
    // Go round the three other words, so that none is favoured.
    return [make(ink, ink), make((ink + 1 + (Math.floor(i / 4) % 3)) % 4, ink)];
  }).flat();
  for (;;) {
    shuffle(list, random);
    if (separate(list)) return list;
  }
}

/** Swaps later trials forward until no ink repeats. False if it gets stuck. */
function separate(list: StroopTrial[]): boolean {
  for (let i = 1; i < list.length; i += 1) {
    if (list[i]!.ink !== list[i - 1]!.ink) continue;
    const j = list.findIndex((t, k) => k > i && t.ink !== list[i - 1]!.ink);
    if (j < 0) return false;
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return true;
}
