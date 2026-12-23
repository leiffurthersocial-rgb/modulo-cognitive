import type { ActivityMeta } from "@/activities/types";

export type DailyItem = Pick<ActivityMeta, "id" | "name" | "minutes" | "category" | "glyph">;

const ENOUGH_MINUTES = 9;
const FEWEST = 3;
const MOST = 4;

/** Days since 1970 on the person's own calendar. */
export const dayNumber = (date: Date) =>
  Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const isSlow = ({ category }: DailyItem) => category === "writing" || category === "calm";

/** The activities a person wants in the daily session. */
export const dailyChoices = <Item extends DailyItem>(activities: readonly Item[], off: readonly string[]) =>
  activities.filter((a) => !off.includes(a.id));

/**
 * Two or three tasks from different categories, then something slower. It
 * depends only on the date, so every page works out the same plan and nothing
 * about missed days needs storing. With few activities to choose from, it
 * repeats categories, and then gets shorter.
 */
export function dailyPlan<Item extends DailyItem>(activities: readonly Item[], day: number): Item[] {
  const slow = activities.filter(isSlow);
  const quick = activities.filter((a) => !isSlow(a));
  const categories = [...new Set(quick.map((a) => a.category))];
  const last = slow[day % slow.length];
  const plan: Item[] = [];
  let minutes = last?.minutes ?? 0;
  for (let i = 0; i < categories.length && plan.length < MOST - 1; i += 1) {
    if (plan.length >= 2 && minutes >= ENOUGH_MINUTES) break;
    const items = quick.filter((a) => a.category === categories[(day * 2 + i) % categories.length]);
    // Moves on once per round of the categories, so each item gets its turn.
    const item = items[(day + Math.floor(day / categories.length)) % items.length]!;
    plan.push(item);
    minutes += item.minutes;
  }
  const rest = quick.filter((a) => !plan.includes(a));
  while (plan.length < (last ? FEWEST - 1 : FEWEST) && rest.length > 0) {
    plan.push(...rest.splice(day % rest.length, 1));
  }
  return last ? [...plan, last] : plan;
}

/** Ends the address of an activity opened as part of the daily session. */
export const TODAY_HASH = "#today";
