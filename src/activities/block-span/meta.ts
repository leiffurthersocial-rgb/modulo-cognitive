import { blockSpan as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "block-span",
  ...copy.meta,
  category: "memory",
  minutes: 2,
  shell: "timed",
  glyph: "##..#..##",
  actions: [],
  measure: { label: copy.measure, unit: copy.unit, better: "higher", whole: true },
  compareBy: ["backward"],
  evidence: "transfer",
  sources: ["melby2016", "simons2016"],
};
