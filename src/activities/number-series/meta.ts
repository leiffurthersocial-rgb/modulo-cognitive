import { numberSeries as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "number-series",
  ...copy.meta,
  category: "reasoning",
  minutes: 4,
  shell: "timed",
  glyph: "..##..###",
  actions: [{ id: "skip", label: copy.actions.skip, key: "KeyS" }],
  measure: { label: copy.measure, unit: "of 10", better: "higher" },
  evidence: "transfer",
  sources: ["rebok2014", "simons2016"],
};
