"use client";

import { useEffect, useState } from "react";
import { home } from "@/copy/en";
import { listSessions } from "@/lib/sessions";

export function LastMeasure({ activity, unit }: { activity: string; unit: string }) {
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    listSessions(activity).then(
      (list) => setLast(list.at(-1)?.measure ?? null),
      () => {},
    );
  }, [activity]);
  if (last === null) return null;
  return (
    <span>
      {home.last} {Math.round(last)} {unit}
    </span>
  );
}
