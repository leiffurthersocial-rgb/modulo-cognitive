import type { ActivityMeta, Category } from "./types";
import { meta as arithmetic } from "./arithmetic/meta";
import { meta as blockSpan } from "./block-span/meta";
import { meta as breathing } from "./breathing/meta";
import { meta as choiceReaction } from "./choice-reaction/meta";
import { meta as digitSpan } from "./digit-span/meta";
import { meta as flanker } from "./flanker/meta";
import { meta as goNoGo } from "./go-no-go/meta";
import { meta as keepWriting } from "./keep-writing/meta";
import { meta as meditation } from "./meditation/meta";
import { meta as mentalRotation } from "./mental-rotation/meta";
import { meta as nBack } from "./n-back/meta";
import { meta as numberSeries } from "./number-series/meta";
import { meta as objectTracking } from "./object-tracking/meta";
import { meta as quickGlance } from "./quick-glance/meta";
import { meta as schulte } from "./schulte/meta";
import { meta as simpleReaction } from "./simple-reaction/meta";
import { meta as stroop } from "./stroop/meta";
import { meta as taskSwitching } from "./task-switching/meta";
import { meta as visualSearch } from "./visual-search/meta";
import { meta as wordPairs } from "./word-pairs/meta";

/** Every activity on the site. Adding one means its folder and a line here. */
export const activities: readonly ActivityMeta[] = [
  nBack,
  digitSpan,
  blockSpan,
  wordPairs,
  simpleReaction,
  choiceReaction,
  quickGlance,
  goNoGo,
  stroop,
  flanker,
  objectTracking,
  taskSwitching,
  mentalRotation,
  arithmetic,
  numberSeries,
  schulte,
  visualSearch,
  keepWriting,
  meditation,
  breathing,
];

export const categoryOrder: readonly Category[] = [
  "memory",
  "learning",
  "speed",
  "attention",
  "reasoning",
  "search",
  "writing",
  "calm",
];

export function activitiesByCategory() {
  return categoryOrder
    .map((category) => ({ category, items: activities.filter((a) => a.category === category) }))
    .filter((group) => group.items.length > 0);
}

export function getActivity(id: string): ActivityMeta | undefined {
  return activities.find((a) => a.id === id);
}
