"use client";

import { ticks } from "@/lib/axis";
import { useWidth } from "./useWidth";

const [H, LEFT, TOP, BOTTOM] = [220, 56, 28, 34];

export interface ChartPoint {
  x: number;
  /** Null if there is nothing to plot here. */
  y: number | null;
  label: string;
}

/** A line through a few measured points. Both axes start at zero, so slopes compare. */
export function PointChart({
  points,
  title,
  summary,
  format,
}: {
  points: readonly ChartPoint[];
  title: string;
  summary: string;
  format: (y: number) => string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const W = width || 320;
  const known = points.filter((p): p is ChartPoint & { y: number } => p.y !== null);
  if (known.length < 2) return null;
  const top = Math.max(...known.map((p) => p.y)) * 1.15;
  const right = Math.max(...points.map((p) => p.x));
  const x = (value: number) => LEFT + 24 + (value / right) * (W - LEFT - 56);
  const y = (value: number) => H - BOTTOM - (value / top) * (H - TOP - BOTTOM);
  return (
    <figure className="max-w-xl">
      <figcaption className="mb-2 text-small text-soft">{title}</figcaption>
      <div ref={ref} style={{ height: H }}>
        <svg width={W} height={H} role="img" aria-label={summary}>
        {ticks(0, top, 3).map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={W} y1={y(t)} y2={y(t)} className="stroke-line" />
            <text x={0} y={y(t) + 5} className="fill-soft text-small">
              {format(t)}
            </text>
          </g>
        ))}
        <polyline
          points={known.map((p) => `${x(p.x)},${y(p.y)}`).join(" ")}
          fill="none"
          strokeWidth="2"
          className="stroke-accent"
        />
        {known.map((p) => (
          <g key={p.x}>
            <rect x={x(p.x) - 5} y={y(p.y) - 5} width="10" height="10" strokeWidth="2" className="fill-accent stroke-surface" />
            <text
              x={x(p.x)}
              y={y(p.y) - 14}
              textAnchor="middle"
              strokeWidth="6"
              paintOrder="stroke"
              className="fill-ink stroke-surface text-small font-semibold"
            >
              {format(p.y)}
            </text>
          </g>
        ))}
        {points.map((p) => (
          <text key={p.x} x={x(p.x)} y={H - 8} textAnchor="middle" className="fill-soft text-small">
            {p.label}
          </text>
        ))}
        </svg>
      </div>
    </figure>
  );
}
