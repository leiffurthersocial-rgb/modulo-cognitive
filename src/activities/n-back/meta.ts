import { nBack as copy } from "@/copy/en";
import type { ActivityMeta } from "../types";

export const meta: ActivityMeta = {
  id: "n-back",
  ...copy.meta,
  category: "memory",
  minutes: 2,
  shell: "timed",
  glyph: "#....#...",
  actions: [
    { id: "position", label: copy.streams.position, key: "KeyF" },
    { id: "letter", label: copy.streams.letter, key: "KeyJ" },
  ],
  measure: { label: copy.measure, unit: "-back", better: "higher", whole: true },
  compareBy: ["mode"],
  evidence: "transfer",
  sources: ["soveri2017", "melby2016", "simons2016"],
};
