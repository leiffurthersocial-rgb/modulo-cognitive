import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import type { Trial } from "@/lib/trials";

export interface FlankerConfig {
  /** A multiple of 4. */
  trials: number;
}

export type Direction = "left" | "right";
export interface FlankerTrial extends Trial {
  answer: Direction;
  neighbours: Direction;
}

export const TIMING = { gapMs: [500, 900], limitMs: 2000, feedbackMs: 0 } as const;

/** Both directions and both conditions equally often, in random order. */
export function generateTrials(seed: number, { trials }: FlankerConfig): FlankerTrial[] {
  return shuffle(
    Array.from({ length: trials }, (_, i): FlankerTrial => {
      const answer = i % 2 ? "right" : "left";
      const congruent = i % 4 < 2;
      const other = answer === "left" ? "right" : "left";
      return { answer, neighbours: congruent ? answer : other, condition: congruent ? "congruent" : "incongruent" };
    }),
    createRandom(seed),
  );
}
