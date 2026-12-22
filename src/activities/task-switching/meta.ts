import { taskSwitching as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "task-switching",
  ...copy.meta,
  category: "reasoning",
  minutes: 2,
  shell: "timed",
  glyph: "##.....##",
  actions: [
    { id: "left", label: copy.sides.left, key: "KeyF" },
    { id: "right", label: copy.sides.right, key: "KeyJ" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  evidence: "transfer",
  sources: ["karbach2009", "simons2016"],
};
