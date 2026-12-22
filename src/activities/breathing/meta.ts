import { breathing as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "breathing",
  ...copy.meta,
  category: "calm",
  minutes: 3,
  shell: "tool",
  glyph: "#.#...#.#",
  actions: [],
  measure: { label: copy.measure, unit: "min", better: "higher" },
  evidence: "wellbeing",
  sources: ["fincham2023"],
};
