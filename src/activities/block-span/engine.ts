import type { Random } from "@/lib/random";
import { pick } from "@/lib/shuffle";

const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** A path over the 3 by 3 grid. No square comes again within three steps. */
export function generatePath(random: Random, length: number): number[] {
  const path: number[] = [];
  while (path.length < length) {
    const recent = path.slice(-3);
    path.push(pick(CELLS.filter((c) => !recent.includes(c)), random));
  }
  return path;
}
