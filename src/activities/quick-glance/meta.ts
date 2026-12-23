import { quickGlance as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "quick-glance",
  ...copy.meta,
  category: "speed",
  minutes: 2,
  shell: "timed",
  glyph: "#...#....",
  actions: [
    { id: "square", label: copy.actions.square, key: "KeyF" },
    { id: "diamond", label: copy.actions.diamond, key: "KeyJ" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  compareBy: ["clutter"],
  evidence: "transfer",
  sources: ["edwards2018", "simons2016"],
};
