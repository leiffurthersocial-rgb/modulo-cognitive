import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import type { Trial } from "@/lib/trials";

export interface ChoiceConfig {
  options: 2 | 4;
  trials: number;
}

export const TIMING = { gapMs: [700, 1500], limitMs: 2000, feedbackMs: 0 } as const;

/** With two squares only the middle keys are used, so the hands stay put. */
export const actionsFor = (options: 2 | 4) => (options === 2 ? ["2", "3"] : ["1", "2", "3", "4"]);

/** Every square equally often, in random order. */
export function generateTrials(seed: number, { options, trials }: ChoiceConfig): Trial[] {
  const actions = actionsFor(options);
  return shuffle(
    Array.from({ length: trials }, (_, i) => ({ answer: actions[i % actions.length]!, condition: "all" })),
    createRandom(seed),
  );
}
