import { stroop as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "stroop",
  ...copy.meta,
  category: "attention",
  minutes: 2,
  shell: "timed",
  glyph: "##.##...#",
  actions: [
    { id: "first", label: "1", key: "KeyD" },
    { id: "second", label: "2", key: "KeyF" },
    { id: "third", label: "3", key: "KeyJ" },
    { id: "fourth", label: "4", key: "KeyK" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  evidence: "practice",
  sources: ["davidson2003", "simons2016"],
};
