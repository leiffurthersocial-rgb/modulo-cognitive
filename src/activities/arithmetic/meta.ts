import { arithmetic as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "arithmetic",
  ...copy.meta,
  category: "reasoning",
  minutes: 2,
  shell: "timed",
  glyph: ".#.###.#.",
  actions: [],
  measure: { label: copy.measure, unit: "of 12", better: "higher", whole: true },
  compareBy: ["operations"],
  evidence: "practice",
  sources: ["ischebeck2009", "simons2016"],
};
