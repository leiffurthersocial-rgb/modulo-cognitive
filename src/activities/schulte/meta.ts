import { schulte as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "schulte",
  ...copy.meta,
  category: "search",
  minutes: 1,
  shell: "timed",
  glyph: "########.",
  actions: [],
  measure: { label: copy.measure, unit: "s", better: "lower" },
  compareBy: ["size", "input"],
  evidence: "practice",
  sources: ["neider2013"],
};
