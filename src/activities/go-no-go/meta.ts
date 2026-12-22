import { goNoGo as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "go-no-go",
  ...copy.meta,
  category: "attention",
  minutes: 2,
  shell: "timed",
  glyph: "####.####",
  actions: [{ id: "go", label: copy.actions.go, key: "Space" }],
  measure: { label: copy.measure, unit: "%", better: "lower" },
  evidence: "practice",
  sources: ["enge2014", "simons2016"],
};
