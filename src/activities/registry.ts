import type { ActivityMeta, Category } from "./types";
import { meta as keepWriting } from "./keep-writing/meta";
import { meta as meditation } from "./meditation/meta";
import { meta as nBack } from "./n-back/meta";
import { meta as simpleReaction } from "./simple-reaction/meta";

/** Every activity on the site. Adding one means its folder and a line here. */
export const activities: readonly ActivityMeta[] = [
  nBack,
  simpleReaction,
  keepWriting,
  meditation,
];

export const categoryOrder: readonly Category[] = [
  "memory",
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
