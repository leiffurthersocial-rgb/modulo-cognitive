import { choiceReaction as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "choice-reaction",
  ...copy.meta,
  category: "speed",
  minutes: 1,
  shell: "timed",
  glyph: "...#.#...",
  actions: [
    { id: "1", label: copy.zoneLabel(1), key: "KeyD" },
    { id: "2", label: copy.zoneLabel(2), key: "KeyF" },
    { id: "3", label: copy.zoneLabel(3), key: "KeyJ" },
    { id: "4", label: copy.zoneLabel(4), key: "KeyK" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  compareBy: ["options", "input"],
  evidence: "practice",
  sources: ["simons2016"],
};
