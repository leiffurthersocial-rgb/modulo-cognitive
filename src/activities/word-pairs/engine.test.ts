import { expect, it } from "vitest";
import { words } from "@/copy/words";
import { createRandom } from "@/lib/random";
import { PairsEngine, STUDY_MS, isRight, makePairs, type Pair } from "./engine";

const review: Pair[] = [["apple", "tiger"], ["cloud", "piano"]];

it("never uses a word twice, nor one from the review", () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const all = [...review, ...makePairs(createRandom(seed), words, 12, review)].flat();
    expect(new Set(all).size).toBe(28);
  }
});

it("lets one slip through, but never takes one word for another", () => {
  for (const typed of ["mountain", " Mountain ", "mountian", "montain", "mounntain", "mountein"]) expect(isRight(typed, "mountain")).toBe(true);
  for (const typed of ["", "m", "mount", "mantin"]) expect(isRight(typed, "mountain")).toBe(false);
  const confused = words.flatMap((a) => words.filter((b) => a !== b && isRight(a, b)).map((b) => `${a} ${b}`));
  expect(confused).toEqual([]);
});

function toRecall(e: PairsEngine) {
  let now = 0;
  e.resume(now);
  while (e.phase === "study") e.frame((now += 100));
  return now;
}

it("shows each pair for its full time, then asks for the one just seen last", () => {
  for (let seed = 0; seed < 50; seed += 1) {
    const e = new PairsEngine({ pairs: 6, review: [] }, words, seed);
    expect(toRecall(e)).toBe(6 * STUDY_MS);
    const order: string[] = [];
    while (e.phase === "recall") {
      order.push(e.current[0]);
      e.answer(e.current[1], 0);
    }
    expect(order.at(-1)).toBe(e.pairs.at(-1)![0]);
    expect([...order].sort()).toEqual(e.pairs.map((p) => p[0]).sort());
    expect(e.result()).toMatchObject({ first: 6, learned: 6, review: null });
  }
});

it("brings a missed pair back, three times at most", () => {
  const e = new PairsEngine({ pairs: 6, review: [] }, words, 1);
  toRecall(e);
  const [never, second] = [e.pairs[0]![0], e.pairs[1]![0]];
  const asked: string[] = [];
  while (e.phase === "recall") {
    const [cue, word] = e.current;
    asked.push(cue);
    const known = cue === never ? false : cue === second ? asked.filter((c) => c === cue).length > 1 : true;
    expect(e.answer(known ? word : "", 0)).toBe(known);
    if (known) continue;
    // Nothing more is taken until the correction is left.
    expect(e.answer(word, 0)).toBeNull();
    e.next(0);
  }
  expect(asked.filter((c) => c === never)).toHaveLength(3);
  expect(asked.filter((c) => c === second)).toHaveLength(2);
  expect(e.result()).toMatchObject({ first: 4, learned: 5 });
});

it("asks for the last run's pairs once before showing new ones", () => {
  const e = new PairsEngine({ pairs: 6, review }, words, 1);
  e.resume(0);
  expect(e.phase).toBe("review");
  e.answer(e.current[1], 0);
  e.answer("wrong", 0);
  expect(e.correcting).toBe(true);
  e.next(0);
  expect(e.phase).toBe("study");
  toRecall(e);
  while (e.phase === "recall") e.answer(e.current[1], 0);
  expect(e.result()).toMatchObject({ first: 6, review: { right: 1, total: 2 } });
});
