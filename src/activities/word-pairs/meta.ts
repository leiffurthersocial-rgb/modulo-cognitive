import { wordPairs as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "word-pairs",
  ...copy.meta,
  category: "learning",
  minutes: 3,
  shell: "timed",
  glyph: "#.##.##.#",
  actions: [],
  measure: { label: copy.measure, unit: "pairs", better: "higher", whole: true },
  compareBy: ["pairs"],
  evidence: "transfer",
  sources: ["rowland2014", "karpicke2008", "cepeda2006"],
};
