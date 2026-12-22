import { meditation as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "meditation",
  ...copy.meta,
  category: "calm",
  minutes: 5,
  shell: "tool",
  glyph: ".#.#.#.#.",
  actions: [],
  measure: { label: copy.measure, unit: "min", better: "higher" },
  evidence: "wellbeing",
  sources: ["goyal2014"],
};
