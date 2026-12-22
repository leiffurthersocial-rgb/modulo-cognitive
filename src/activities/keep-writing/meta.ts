import { keepWriting as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "keep-writing",
  ...copy.meta,
  category: "writing",
  minutes: 5,
  shell: "tool",
  glyph: "#####....",
  actions: [],
  measure: { label: copy.measure, unit: "words", better: "higher" },
  evidence: "wellbeing",
  sources: [],
};
