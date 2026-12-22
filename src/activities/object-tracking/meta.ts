import { objectTracking as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "object-tracking",
  ...copy.meta,
  category: "attention",
  minutes: 2,
  shell: "timed",
  glyph: ".#.#....#",
  actions: [],
  measure: { label: copy.measure, unit: copy.units, better: "higher" },
  evidence: "practice",
  sources: ["romeas2025", "harenberg2022"],
};
