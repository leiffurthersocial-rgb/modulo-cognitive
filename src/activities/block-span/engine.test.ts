import { expect, it } from "vitest";
import { createRandom } from "@/lib/random";
import { generatePath } from "./engine";

it("covers the grid without coming back within three steps", () => {
  const seen = new Set<number>();
  for (let seed = 0; seed < 500; seed += 1) {
    const path = generatePath(createRandom(seed), 12);
    expect(path).toHaveLength(12);
    path.forEach((c, i) => {
      seen.add(c);
      expect(path.slice(Math.max(0, i - 3), i)).not.toContain(c);
    });
  }
  expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
