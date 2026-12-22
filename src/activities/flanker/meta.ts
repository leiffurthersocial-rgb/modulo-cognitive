import { flanker as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "flanker",
  ...copy.meta,
  category: "attention",
  minutes: 2,
  shell: "timed",
  glyph: "...###...",
  actions: [
    { id: "left", label: copy.actions.left, key: "ArrowLeft" },
    { id: "right", label: copy.actions.right, key: "ArrowRight" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  evidence: "practice",
  sources: ["enge2014", "simons2016"],
};
