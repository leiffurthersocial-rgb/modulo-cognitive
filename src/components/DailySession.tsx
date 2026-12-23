"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { TODAY_HASH, dailyChoices, dailyPlan, dayNumber, startOfDay, type DailyItem } from "@/lib/daily";
import { useSettings } from "@/lib/settings";
import { isReturning, listSessions } from "@/lib/sessions";
import { buttonStyles } from "./Button";
import { GlyphMark } from "./Glyph";

export interface DailyText {
  title: string;
  minutes: string;
  done: string;
  start: string;
  carryOn: string;
  allDone: string;
}

const never = () => () => {};

/**
 * Today's three or four activities. The page reserves its height before this
 * runs, so nothing moves. Text comes as props to keep en.ts off the home page.
 */
export function DailySession({ activities, text }: { activities: DailyItem[]; text: DailyText }) {
  const day = useSyncExternalStore(never, () => (isReturning() ? dayNumber(new Date()) : null), () => null);
  const { dailyOff } = useSettings();
  const plan = useMemo(
    () => (day === null ? [] : dailyPlan(dailyChoices(activities, dailyOff), day)),
    [activities, dailyOff, day],
  );
  const [done, setDone] = useState<ReadonlySet<string> | null>(null);

  useEffect(() => {
    if (day === null) return;
    const today = startOfDay(new Date());
    Promise.all(
      plan.map(async ({ id }) => ((await listSessions(id)).at(-1)?.startedAt ?? 0) >= today && id),
    ).then(
      (ids) => setDone(new Set(ids.filter((id) => id !== false))),
      () => setDone(new Set()),
    );
  }, [plan, day]);

  const next = done && plan.find((a) => !done.has(a.id));
  return (
    <section
      aria-labelledby="today"
      className="returning border-t border-line py-6 md:grid-cols-[13rem_1fr] md:gap-8"
    >
      <h2 id="today" className="mb-2 text-soft md:mb-0 md:pt-2.5">
        {text.title}
      </h2>
      {/* Room for four rows and the button. */}
      <div className="min-h-60">
        <ul>
          {plan.map((a) => (
            <li key={a.id} className="flex min-h-11 items-center gap-4">
              <GlyphMark glyph={a.glyph} className="size-6" />
              <a href={`/activities/${a.id}${TODAY_HASH}`} className="flex min-h-11 items-center font-semibold hover:underline">
                {a.name}
              </a>
              <span className="text-small text-soft">
                {done?.has(a.id) ? text.done : `${a.minutes} ${text.minutes}`}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex min-h-12 items-center">
          {next && (
            <a href={`/activities/${next.id}${TODAY_HASH}`} className={buttonStyles.primary}>
              {done.size > 0 ? text.carryOn : text.start}
            </a>
          )}
          {done && !next && <p className="text-soft">{text.allDone}</p>}
        </div>
      </div>
    </section>
  );
}
