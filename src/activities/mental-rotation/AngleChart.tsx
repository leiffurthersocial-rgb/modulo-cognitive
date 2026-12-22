"use client";

import { useWidth } from "@/components/useWidth";
import { mentalRotation as copy } from "@/copy/en";
import { ticks } from "@/lib/axis";
import type { RotationResult } from "./engine";

const [H, LEFT, TOP, BOTTOM] = [220, 56, 28, 34];

/** Median time against angle. The axis starts at zero, so slopes compare. */
export function AngleChart({ points }: { points: RotationResult["byAngle"] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const W = width || 320;
  const known = points.filter((p): p is typeof p & { medianMs: number } => p.medianMs !== null);
  if (known.length < 2) return null;
  const top = Math.max(...known.map((p) => p.medianMs)) * 1.15;
  const x = (angle: number) => LEFT + 24 + (angle / 180) * (W - LEFT - 56);
  const y = (ms: number) => H - BOTTOM - (ms / top) * (H - TOP - BOTTOM);
  const summary = points
    .map((p) => copy.chartItem(p.angle, p.medianMs === null ? null : copy.seconds(p.medianMs)))
    .join(", ");
  return (
    <figure className="max-w-xl">
      <figcaption className="mb-2 text-small text-soft">{copy.chartTitle}</figcaption>
      <div ref={ref} style={{ height: H }}>
        <svg width={W} height={H} role="img" aria-label={summary}>
        {ticks(0, top, 3).map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={W} y1={y(t)} y2={y(t)} className="stroke-line" />
            <text x={0} y={y(t) + 5} className="fill-soft text-small">
              {copy.seconds(t)}
            </text>
          </g>
        ))}
        <polyline
          points={known.map((p) => `${x(p.angle)},${y(p.medianMs)}`).join(" ")}
          fill="none"
          strokeWidth="2"
          className="stroke-accent"
        />
        {known.map((p) => (
          <g key={p.angle}>
            <rect x={x(p.angle) - 5} y={y(p.medianMs) - 5} width="10" height="10" strokeWidth="2" className="fill-accent stroke-surface" />
            <text
              x={x(p.angle)}
              y={y(p.medianMs) - 14}
              textAnchor="middle"
              strokeWidth="6"
              paintOrder="stroke"
              className="fill-ink stroke-surface text-small font-semibold"
            >
              {copy.seconds(p.medianMs)}
            </text>
          </g>
        ))}
        {points.map((p) => (
          <text key={p.angle} x={x(p.angle)} y={H - 8} textAnchor="middle" className="fill-soft text-small">
            {copy.angle(p.angle)}
          </text>
        ))}
        </svg>
      </div>
    </figure>
  );
}
