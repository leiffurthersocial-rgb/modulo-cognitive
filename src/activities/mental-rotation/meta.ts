import { mentalRotation as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "mental-rotation",
  ...copy.meta,
  category: "reasoning",
  minutes: 3,
  shell: "timed",
  glyph: "#..#..##.",
  actions: [
    { id: "same", label: copy.actions.same, key: "KeyF" },
    { id: "mirrored", label: copy.actions.mirrored, key: "KeyJ" },
  ],
  measure: { label: copy.measure, unit: "ms", better: "lower" },
  evidence: "transfer",
  sources: ["uttal2013"],
};
