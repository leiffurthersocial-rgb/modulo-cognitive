"use client";

import { useEffect, useState } from "react";
import { isReturning, listSessions, measuresOf } from "@/lib/sessions";

const rounded = (value: number) => (Math.abs(value) < 20 ? Math.round(value * 10) / 10 : Math.round(value));

/** "272 to 305 ms", or a single value if both ends look the same. */
export function formatRange(low: number, high: number, unit: string, join: (low: string, high: string) => string) {
  const last = formatMeasure(high, unit);
  return rounded(low) === rounded(high) ? last : join(`${rounded(low)}`, last);
}

/** "284 ms" and "3-back": a unit that begins with a hyphen joins the number. */
export function formatMeasure(value: number, unit: string) {
  const number = rounded(value);
  return unit.startsWith("-") ? `${number}${unit}` : `${number} ${unit}`;
}

/** Takes its text as a prop: importing en.ts here would put every text on the home page. */
export function LastMeasure({ activity, unit, label }: { activity: string; unit: string; label: string }) {
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    if (!isReturning()) return;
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
