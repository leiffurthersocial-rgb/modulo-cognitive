import { digitSpan as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "digit-span",
  ...copy.meta,
  category: "memory",
  minutes: 2,
  shell: "timed",
  glyph: "#..##.###",
  actions: [],
  measure: { label: copy.measure, unit: copy.unit, better: "higher" },
  evidence: "transfer",
  sources: ["melby2016", "simons2016"],
};
