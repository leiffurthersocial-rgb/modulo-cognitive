import { createRandom } from "@/lib/random";
import { pick, shuffle } from "@/lib/shuffle";
import type { Trial } from "@/lib/trials";

export interface SwitchConfig {
  /** Trials that count, half of them switches. One more opens the run. */
  trials: number;
}

export type Rule = "parity" | "size";
export type Side = "left" | "right";

export interface SwitchTrial extends Trial {
  rule: Rule;
  digit: number;
  answer: Side;
}

export const TIMING = { gapMs: [500, 800], limitMs: 4000, feedbackMs: 0 } as const;
const DIGITS = [1, 2, 3, 4, 6, 7, 8, 9];

/** Odd and smaller than 5 are on the left; even and larger are on the right. */
export const sideOf = (rule: Rule, digit: number): Side =>
  (rule === "parity" ? digit % 2 === 1 : digit < 5) ? "left" : "right";

/**
 * Exactly half the counted trials change the rule. In each half, half the
 * digits call for the same side under both rules and half don't, so a switch is
 * never harder merely because its digits are.
 */
export function generateTrials(seed: number, { trials }: SwitchConfig): SwitchTrial[] {
  const random = createRandom(seed);
  const plan = shuffle(
    Array.from({ length: trials }, (_, i) => ({ switches: i % 2 === 0, agrees: i % 4 < 2 })),
    random,
  );
  let rule: Rule = random() < 0.5 ? "parity" : "size";
  const first = pick(DIGITS, random);
  const list: SwitchTrial[] = [{ rule, digit: first, answer: sideOf(rule, first), condition: "first" }];
  for (const { switches, agrees } of plan) {
    if (switches) rule = rule === "parity" ? "size" : "parity";
    const digit = pick(
      DIGITS.filter((d) => d !== list.at(-1)!.digit && (sideOf("parity", d) === sideOf("size", d)) === agrees),
      random,
    );
    list.push({ rule, digit, answer: sideOf(rule, digit), condition: switches ? "switch" : "repeat" });
  }
  return list;
}
