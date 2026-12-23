import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import { median } from "@/lib/stats";
import { FEWEST_FOR_MEDIAN, summarise, type Trial, type TrialRunner, type TrialSummary } from "@/lib/trials";

export interface SearchConfig {
  trials: number;
}
export const SIZES = [8, 16, 24] as const;
export const TIMING = { gapMs: [600, 1000], limitMs: 10_000, feedbackMs: 0 } as const;

/** Cells along each side of the invisible grid that keeps shapes apart. */
export const GRID = 7;
export type Kind = "filled-circle" | "filled-square" | "hollow-circle";
export interface Item {
  kind: Kind;
  /** Centre, in cells. */
  x: number;
  y: number;
}
export interface SearchTrial extends Trial {
  answer: "there" | "absent";
  size: number;
  items: Item[];
}

/**
 * The target is the only filled circle. Half the others share its fill and half
 * its shape, so neither alone gives it away.
 */
function makeItems(random: () => number, size: number, there: boolean): Item[] {
  const cells = shuffle(Array.from({ length: GRID * GRID }, (_, i) => i), random).slice(0, size);
  return cells.map((cell, i) => ({
    kind: there && i === 0 ? "filled-circle" : i % 2 === 0 ? "filled-square" : "hollow-circle",
    x: (cell % GRID) + 0.5 + (random() - 0.5) * 0.3,
    y: Math.floor(cell / GRID) + 0.5 + (random() - 0.5) * 0.3,
  }));
}

/** Each size equally often, half of each with the target. */
export function generateTrials(seed: number, { trials }: SearchConfig): SearchTrial[] {
  const random = createRandom(seed);
  const plan = Array.from({ length: trials }, (_, i) => ({ size: SIZES[i % 3]!, there: Math.floor(i / 3) % 2 === 0 }));
  return shuffle(plan, random).map(({ size, there }) => ({
    answer: there ? "there" : "absent",
    condition: `${there ? "there" : "absent"}-${size}`,
    size,
    items: makeItems(random, size, there),
  }));
}

export interface SearchResult extends TrialSummary {
  /** Only displays that held the target, answered correctly. */
  bySize: { size: number; medianMs: number | null }[];
  /** Extra time for each further shape, from a straight line through bySize. */
  perItemMs: number | null;
}

/** Least squares slope. */
export function slope(points: readonly { x: number; y: number }[]): number {
  const mean = (of: (p: { x: number; y: number }) => number) => points.reduce((sum, p) => sum + of(p), 0) / points.length;
  const [mx, my] = [mean((p) => p.x), mean((p) => p.y)];
  return points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
}

export function score(runner: TrialRunner<SearchTrial>): SearchResult {
  const bySize = SIZES.map((size) => {
    const ms = runner.records.filter((r) => r.condition === `there-${size}` && r.correct).map((r) => r.ms!);
    return { size, medianMs: ms.length >= FEWEST_FOR_MEDIAN ? median(ms) : null };
  });
  const known = bySize.flatMap(({ size, medianMs }) => (medianMs === null ? [] : [{ x: size, y: medianMs }]));
  return {
    ...summarise(runner.records, runner.early),
    bySize,
    perItemMs: known.length === SIZES.length ? slope(known) : null,
  };
}
