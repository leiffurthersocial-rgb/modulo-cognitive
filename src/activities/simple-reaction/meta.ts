import { simpleReaction as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "simple-reaction",
  ...copy.meta,
  category: "speed",
  minutes: 1,
  shell: "timed",
  glyph: "....#....",
  actions: [{ id: "respond", label: copy.actions.respond, key: "Space" }],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  compareBy: ["input"],
  evidence: "practice",
  sources: ["ando2004", "woods2015", "simons2016"],
};
