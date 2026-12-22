"use client";

import { useEffect, useState } from "react";
import { listSessions, measuresOf } from "@/lib/sessions";

/** "284 ms" and "3-back": a unit that begins with a hyphen joins the number. */
export function formatMeasure(value: number, unit: string) {
  const number = value < 20 ? Math.round(value * 10) / 10 : Math.round(value);
  return unit.startsWith("-") ? `${number}${unit}` : `${number} ${unit}`;
}

/** Takes its text as a prop: importing en.ts here would put every text on the home page. */
export function LastMeasure({ activity, unit, label }: { activity: string; unit: string; label: string }) {
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    listSessions(activity).then(
      (list) => setLast(measuresOf(list).at(-1) ?? null),
      () => {},
    );
  }, [activity]);
  if (last === null) return null;
  return (
    <span>
      {label} {formatMeasure(last, unit)}
    </span>
  );
}
