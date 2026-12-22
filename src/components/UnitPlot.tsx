"use client";

import { binValues, ticks } from "@/lib/axis";
import { useWidth } from "./useWidth";

const CELL = 20;
const GAP = 2;
const AXIS = 28;

/** A distribution built from one square per trial. The band marks the middle half. */
export function UnitPlot({
  values,
  low,
  high,
  title,
  summary,
  format,
}: {
  values: readonly number[];
  low: number;
  high: number;
  title: string;
  summary: string;
  format: (value: number) => string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const pitch = CELL + GAP;
  // Two spare columns on each side keep the axis labels inside the drawing.
  const available = Math.max(8, Math.floor(width / pitch));
  const { size, bins } = binValues(values, Math.max(4, Math.min(available - 4, 30)));
  const columns = Math.min(available, Math.max(bins.length + 8, 20));
  const tallest = Math.max(...bins.map((b) => b.values.length));
  const plotHeight = Math.max(3, tallest) * pitch;
  const pad = Math.max(2, Math.floor((columns - bins.length) / 2));
  const start = (bins[0]?.start ?? 0) - pad * size;
  const x = (value: number) => ((value - start) / size) * pitch;
  const end = start + columns * size;

  return (
    <figure>
      <figcaption className="mb-4 text-small text-soft">{title}</figcaption>
      <div ref={ref} style={{ height: plotHeight + AXIS }}>
        {width > 0 && (
          <svg width={width} height={plotHeight + AXIS} role="img" aria-label={summary}>
            <rect x={x(low)} y={0} width={Math.max(1, x(high) - x(low))} height={plotHeight} className="fill-empty" />
            {bins.flatMap((bin) =>
              bin.values.map((value, i) => (
                <rect
                  key={`${bin.start}-${i}`}
                  x={x(bin.start) + GAP / 2}
                  y={plotHeight - (i + 1) * pitch}
                  width={CELL}
                  height={CELL}
                  className="fill-accent"
                >
                  <title>{format(value)}</title>
                </rect>
              )),
            )}
            <line x1={0} x2={columns * pitch} y1={plotHeight + 0.5} y2={plotHeight + 0.5} className="stroke-edge" />
            {ticks(start, end, Math.max(2, Math.floor((columns * pitch) / 110)))
              .filter((t) => x(t) > 24 && x(t) < columns * pitch - 24)
              .map((t) => (
                <text key={t} x={x(t)} y={plotHeight + 20} textAnchor="middle" className="fill-soft text-small">
                  {format(t)}
                </text>
              ))}
          </svg>
        )}
      </div>
    </figure>
  );
}
