"use client";

import { useSyncExternalStore } from "react";
import { buttonStyles } from "@/components/Button";
import { daily as copy } from "@/copy/en";
import { useSettings } from "@/lib/settings";
import { TODAY_HASH, dailyChoices, dailyPlan, dayNumber, type DailyItem } from "@/lib/daily";

const subscribe = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

export interface TodayPlace {
  position: number;
  count: number;
  next: DailyItem | null;
}

/** Where this activity stands in today's session, if it was opened from it. */
export function useToday(id: string, all: readonly DailyItem[]): TodayPlace | null {
  const inSession = useSyncExternalStore(subscribe, () => window.location.hash === TODAY_HASH, () => false);
  const { dailyOff } = useSettings();
  if (!inSession) return null;
  const plan = dailyPlan(dailyChoices(all, dailyOff), dayNumber(new Date()));
  const at = plan.findIndex((item) => item.id === id);
  return at < 0 ? null : { position: at + 1, count: plan.length, next: plan[at + 1] ?? null };
}

const address = (item: DailyItem) => `/activities/${item.id}${TODAY_HASH}`;

export function TodayBar({ place }: { place: TodayPlace | null }) {
  if (!place) return null;
  return (
    <p className="-mt-2 mb-8 flex min-h-11 flex-wrap items-center gap-x-6 text-small text-soft">
      <span>{copy.place(place.position, place.count)}</span>
      <a href={place.next ? address(place.next) : "/"} className="flex min-h-11 items-center prose-link">
        {place.next ? copy.skipTo(place.next.name) : copy.skipLast}
      </a>
    </p>
  );
}

export function TodayNext({ place }: { place: TodayPlace | null }) {
  if (!place) return null;
  return place.next ? (
    <a href={address(place.next)} className={buttonStyles.primary}>
      {copy.next(place.next.name)}
    </a>
  ) : (
    <a href="/" className={buttonStyles.primary}>
      {copy.finish}
    </a>
  );
}
