import { visualSearch as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "visual-search",
  ...copy.meta,
  category: "search",
  minutes: 2,
  shell: "timed",
  glyph: "..#......",
  actions: [
    { id: "there", label: copy.actions.there, key: "KeyF" },
    { id: "absent", label: copy.actions.absent, key: "KeyJ" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  compareBy: ["input"],
  evidence: "practice",
  sources: ["reavis2018", "simons2016"],
};
