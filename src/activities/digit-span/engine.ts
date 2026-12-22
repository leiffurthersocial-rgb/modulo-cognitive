import type { Random } from "@/lib/random";
import { pick } from "@/lib/shuffle";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** How many digits must pass before one may come again. */
const APART = 3;

/**
 * Digits with nothing to hold on to: no digit again within three places, and no
 * step of one up or down twice in a row (as in 3 4 5).
 */
export function generateDigits(random: Random, length: number): number[] {
  const sequence: number[] = [];
  while (sequence.length < length) {
    const [a, b] = [sequence.at(-2), sequence.at(-1)];
    const recent = sequence.slice(-APART);
    const step = a !== undefined && b !== undefined ? b - a : 0;
    const run = Math.abs(step) === 1 ? b! + step : -1;
    sequence.push(pick(DIGITS.filter((d) => !recent.includes(d) && d !== run), random));
  }
  return sequence;
}
