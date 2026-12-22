"use client";

import { useState } from "react";
import { charts } from "@/copy/en";
import { ticks } from "@/lib/axis";
import { useWidth } from "./useWidth";

const HEIGHT = 192;
const TOP = 28;
const BOTTOM = 32;
const LEFT = 56;
const RIGHT = 16;
const MAX_POINTS = 30;

/** One measure over successive runs, with the person's own median. */
export function TrendChart({
  values: all,
  middle,
  title,
  format,
  whole = false,
  middleLabel = charts.earlierMedian,
}: {
  values: readonly number[];
  /** The median to draw, usually of the runs before the latest. */
  middle: number;
  title: string;
  format: (value: number) => string;
  /** For measures that only take whole numbers, such as levels. */
  whole?: boolean;
  middleLabel?: (value: string) => string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const values = all.slice(-MAX_POINTS);
  const low = Math.min(middle, ...values);
  const high = Math.max(middle, ...values);
  // Leave room so that ordinary variation doesn't look like a cliff.
  const margin = Math.max((high - low) * 0.25, Math.abs(middle) * 0.08, whole ? 0.6 : 0) || 1;
  const bottom = low - margin;
  const top = high + margin;
  const x = (i: number) => LEFT + (i * (width - LEFT - RIGHT)) / Math.max(1, values.length - 1);
  const y = (v: number) => HEIGHT - BOTTOM - ((v - bottom) / (top - bottom)) * (HEIGHT - TOP - BOTTOM);
  const shown = active ?? values.length - 1;
  const shownX = Math.min(Math.max(x(shown), LEFT + 20), width - 28);

  // Above a rising line and below a falling one, clear of the line itself.
  const falling = shown > 0 && values[shown]! < values[shown - 1]!;
  const labelY = y(values[shown]!) + (falling ? 26 : -14);

  const pick = (clientX: number, target: Element) => {
    const at = clientX - target.getBoundingClientRect().left;
    const step = (width - LEFT - RIGHT) / Math.max(1, values.length - 1);
    setActive(Math.min(values.length - 1, Math.max(0, Math.round((at - LEFT) / step))));
  };

  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap justify-between gap-x-6 text-small text-soft">
        <span>{title}</span>
        <span className="flex items-center gap-2">
          <svg width="18" height="2" aria-hidden="true">
            <line x2="18" y1="1" y2="1" strokeWidth="1.5" strokeDasharray="6 4" className="stroke-soft" />
          </svg>
          {middleLabel(format(middle))}
        </span>
      </figcaption>
      <div ref={ref} style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={charts.trendLabel(values.length, format(values[0]!), format(values.at(-1)!))}
            onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
            onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
            onPointerLeave={() => setActive(null)}
          >
            {ticks(bottom, top, 3).filter((t) => !whole || Number.isInteger(t)).map((t) => (
              <g key={t}>
                <line x1={LEFT} x2={width} y1={y(t)} y2={y(t)} className="stroke-line" />
                <text x={0} y={y(t) + 5} className="fill-soft text-small">
                  {format(t)}
                </text>
              </g>
            ))}
            <line
              x1={LEFT}
              x2={width}
              y1={y(middle)}
              y2={y(middle)}
              strokeWidth="1.5"
              strokeDasharray="6 4"
              className="stroke-soft"
            />
            <polyline
              points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              className="stroke-accent"
            />
            {values.map((v, i) => (
              <rect
                key={i}
                x={x(i) - 5}
                y={y(v) - 5}
                width={10}
                height={10}
                strokeWidth="2"
                className={`stroke-surface ${i === shown ? "fill-ink" : "fill-accent"}`}
              />
            ))}
            <text x={shownX} y={labelY} textAnchor="middle" strokeWidth="6" paintOrder="stroke" className="fill-ink stroke-surface font-semibold">
              {format(values[shown]!)}
            </text>
          </svg>
        )}
      </div>
    </figure>
  );
}
