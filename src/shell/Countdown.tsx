"use client";

import { useEffect, useRef, useState } from "react";
import { shell as copy } from "@/copy/en";
import { startFrameLoop } from "@/lib/timing";

const STEP_MS = 800;
const FROM = 3;

export function Countdown({ label, onDone }: { label: (string | null | undefined)[]; onDone: () => void }) {
  const [left, setLeft] = useState(FROM);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    let start: number | null = null;
    const stop = startFrameLoop((now) => {
      start ??= now;
      const next = FROM - Math.floor((now - start) / STEP_MS);
      if (next > 0) {
        setLeft(next);
      } else {
        stop();
        done.current();
      }
    });
    return stop;
  }, []);

  return (
    <div className="flex flex-col items-center gap-6" data-testid="countdown">
      <p className="text-soft">{label.filter(Boolean).join(", ") || copy.countdownLabel}</p>
      <p className="text-figure font-medium" aria-live="assertive">
        {left}
      </p>
    </div>
  );
}
