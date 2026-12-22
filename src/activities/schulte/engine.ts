import { createRandom } from "@/lib/random";
import { shuffle } from "@/lib/shuffle";
import { median } from "@/lib/stats";

export interface SchulteConfig {
  size: number;
}
export const SIZES = [3, 4, 5, 6, 7] as const;

export function generateGrid(seed: number, size: number): number[] {
  return shuffle(Array.from({ length: size * size }, (_, i) => i + 1), createRandom(seed));
}

export interface SchulteResult {
  totalMs: number;
  mistakes: number;
  /** Median time from one number to the next. */
  medianStepMs: number;
  size: number;
}

export class SchulteEngine {
  readonly grid: number[];
  next = 1;
  mistakes = 0;
  /** Cell of the last wrong choice, until a right one follows. */
  wrong: number | null = null;
  private start = 0;
  private readonly found: number[] = [];

  constructor(
    readonly size: number,
    seed: number,
  ) {
    this.grid = generateGrid(seed, size);
  }

  /** The frame in which the grid was painted. */
  begin(now: number) {
    this.start = now;
  }
  get done() {
    return this.next > this.grid.length;
  }

  choose(cell: number, time: number): boolean {
    if (this.done || this.start === 0) return false;
    if (this.grid[cell] === this.next) {
      this.found.push(time);
      this.next += 1;
      this.wrong = null;
    } else {
      this.mistakes += 1;
      this.wrong = cell;
    }
    return true;
  }

  result(): SchulteResult {
    const steps = this.found.map((t, i) => t - (i === 0 ? this.start : this.found[i - 1]!));
    return {
      totalMs: (this.found.at(-1) ?? this.start) - this.start,
      mistakes: this.mistakes,
      medianStepMs: median(steps),
      size: this.size,
    };
  }
}
