import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import { median } from "@/lib/stats";
import { summarise, type Trial, type TrialRunner, type TrialSummary } from "@/lib/trials";

export interface RotationConfig {
  /** A multiple of 8. */
  trials: number;
}

export type Cell = readonly [x: number, y: number];

/**
 * Shapes of five squares that no turn can bring onto their mirror image. With
 * any other shape, "same or mirrored" would have no answer.
 */
export const SHAPES: readonly (readonly Cell[])[] = [
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
  [[1, 0], [1, 1], [0, 2], [1, 2], [0, 3]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
];

export const ANGLES = [0, 60, 120, 180] as const;
export const TIMING = { gapMs: [500, 700], limitMs: 10_000, feedbackMs: 0 } as const;

export interface RotationTrial extends Trial {
  shape: number;
  /** Clockwise turn of the second shape. Negative turns the other way. */
  turn: number;
  mirrored: boolean;
  answer: "same" | "mirrored";
}

/** Every angle equally often, half of each mirrored. */
export function generateTrials(seed: number, { trials }: RotationConfig): RotationTrial[] {
  const random = createRandom(seed);
  const shapes = shuffle(SHAPES.map((_, i) => i), random);
  return shuffle(
    Array.from({ length: trials }, (_, i): RotationTrial => {
      const angle = ANGLES[i % 4]!;
      const mirrored = i % 8 >= 4;
      return {
        shape: shapes[(i + Math.floor(i / 5)) % 5]!,
        turn: random() < 0.5 && angle !== 180 && angle !== 0 ? -angle : angle,
        mirrored,
        answer: mirrored ? "mirrored" : "same",
        condition: String(angle),
      };
    }),
    random,
  );
}

export interface RotationResult extends TrialSummary {
  byAngle: { angle: number; medianMs: number | null; correct: number; total: number }[];
}

export function score(runner: TrialRunner<RotationTrial>): RotationResult {
  return {
    ...summarise(runner.records, runner.early),
    byAngle: ANGLES.map((angle) => {
      const own = runner.records.filter((r) => r.condition === String(angle));
      const ms = own.filter((r) => r.correct).map((r) => r.ms!);
      // Fewer than three would let one slow answer stand for the angle.
      return { angle, medianMs: ms.length >= 3 ? median(ms) : null, correct: ms.length, total: own.length };
    }),
  };
}
