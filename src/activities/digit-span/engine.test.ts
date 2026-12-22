import { expect, it } from "vitest";
import { createRandom } from "@/lib/random";
import { generateDigits } from "./engine";

it("never repeats a digit within three places or counts up or down", () => {
  const seen = new Set<number>();
  for (let seed = 0; seed < 500; seed += 1) {
    const s = generateDigits(createRandom(seed), 12);
    expect(s).toHaveLength(12);
    s.forEach((d, i) => {
      seen.add(d);
      expect(s.slice(Math.max(0, i - 3), i)).not.toContain(d);
      if (i > 1) {
        const [x, y] = [s[i - 1]! - s[i - 2]!, d - s[i - 1]!];
        expect(x === y && Math.abs(x) === 1).toBe(false);
      }
    });
  }
  expect(seen.size).toBe(10);
});
