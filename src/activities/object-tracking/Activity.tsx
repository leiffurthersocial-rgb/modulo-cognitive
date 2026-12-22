"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ActivityModule, StageProps } from "@/activities/types";
import { ColumnPlot } from "@/components/ColumnPlot";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { objectTracking as copy } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { useStageInput } from "@/shell/useStageInput";
import { DOTS, RADIUS, TrackingEngine, type TrackingConfig, type TrackingResult } from "./engine";

/** Keys 1 to 9 and 0, matching the numbers drawn on the dots. */
const KEYS = Object.fromEntries(
  Array.from({ length: DOTS }, (_, i) => [i, [`Digit${(i + 1) % 10}`, `Numpad${(i + 1) % 10}`]]),
);
/** How far from a dot a tap still counts, as a share of the field. */
const REACH = 0.075;

interface Colours {
  ink: string;
  soft: string;
  surface: string;
  accent: string;
}

function draw(context: CanvasRenderingContext2D, side: number, e: TrackingEngine, colours: Colours, font: string) {
  context.clearRect(0, 0, side, side);
  const r = RADIUS * side;
  const circle = (x: number, y: number, radius: number) => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
  };
  e.dots.forEach((dot, i) => {
    const [x, y] = [dot.x * side, dot.y * side];
    const marked = (e.phase === "mark" || e.phase === "feedback") && e.targets.has(i);
    circle(x, y, r);
    context.fillStyle = marked ? colours.accent : colours.soft;
    context.fill();
    // A ring as well as a colour: during marking for the targets, later for picks.
    if (e.phase === "mark" ? marked : e.picked.has(i)) {
      circle(x, y, r * 1.45);
      context.lineWidth = r * 0.22;
      context.strokeStyle = colours.ink;
      context.stroke();
    }
    if (e.phase === "pick") {
      context.fillStyle = colours.surface;
      context.font = `600 ${r * 1.25}px ${font}`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String((i + 1) % 10), x, y + r * 0.08);
    }
  });
}

function Stage({ config, seed, running, onFinish }: StageProps<TrackingConfig, TrackingResult>) {
  const [engine] = useState(() => new TrackingEngine(config, seed));
  const [, redraw] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const swatches = useRef<HTMLSpanElement>(null);
  const paint = useRef(() => {});

  const { pointerProps, inputUsed } = useStageInput(running, KEYS, (action, time) => {
    if (!engine.pick(Number(action), time)) return;
    paint.current();
    redraw((n) => n + 1);
  });
  const latest = useRef({ onFinish, inputUsed });
  useEffect(() => {
    latest.current = { onFinish, inputUsed };
  });

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext("2d")!;
    const [ink, soft, surface, accent] = [...swatches.current!.children].map((c) => getComputedStyle(c).color);
    const colours = { ink, soft, surface, accent } as Colours;
    const font = getComputedStyle(document.body).fontFamily;
    let side = 0;
    paint.current = () => draw(context, side, engine, colours, font);
    const observer = new ResizeObserver(([entry]) => {
      side = entry!.contentRect.width;
      // Beyond 2 the eye gains nothing and the canvas costs far more to fill.
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      element.width = element.height = Math.round(side * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.current();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [engine]);

  useEffect(() => {
    if (!running) return;
    let started = false;
    const stop = startFrameLoop((now) => {
      const changed = started ? engine.frame(now) : true;
      if (!started) {
        started = true;
        engine.resume(now);
      }
      if (changed || engine.phase === "move") paint.current();
      if (!changed) return;
      if (engine.phase === "done") {
        stop();
        latest.current.onFinish(engine.result(), latest.current.inputUsed());
      } else redraw((n) => n + 1);
    });
    return stop;
  }, [running, engine]);

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.width] as const;
    const dot = engine.nearest(at[0], at[1], REACH);
    if (dot >= 0) pointerProps(`${dot}`).onPointerDown(event);
  };

  const { phase, count, picked, trials } = engine;
  const last = trials.at(-1);
  return (
    <div
      data-testid="tracking"
      data-phase={phase}
      className="mx-auto flex size-full flex-col items-center px-3 pt-14 pb-4 select-none"
    >
      <span ref={swatches} hidden>
        <i className="text-ink" />
        <i className="text-soft" />
        <i className="text-surface" />
        <i className="text-accent" />
      </span>
      <p className="min-h-14 text-center text-lead" role="status">
        {phase === "mark"
          ? copy.watch(count)
          : phase === "move"
            ? copy.moving
            : phase === "pick"
              ? copy.pick(count - picked.size)
              : last
                ? copy.found(last.found, last.targets)
                : null}
      </p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <canvas
          ref={canvas}
          role="img"
          aria-label={copy.field}
          onPointerDown={onPointerDown}
          className="aspect-square w-full max-w-[76dvh] touch-none border border-line"
        />
      </div>
    </div>
  );
}

const Results: ActivityModule<TrackingConfig, TrackingResult>["Results"] = ({ result, previous }) => {
  const earlier = measuresOf(previous);
  return (
    <div className="space-y-12">
      <Figure value={`${result.best}`} unit={copy.unit(result.best)} label={copy.best} />
      <Facts
        items={[
          {
            label: copy.perfect,
            value: copy.outOf(result.trials.filter((t) => t.found === t.targets).length, result.trials.length),
          },
          ...(earlier.length > 0 ? [{ label: copy.usual, value: `${median(earlier)}` }] : []),
        ]}
      />
      <ColumnPlot
        columns={result.trials.map((t) => ({ height: t.targets, filled: t.found }))}
        title={copy.chartTitle}
        summary={result.trials.map((t) => copy.chartItem(t.found, t.targets)).join(", ")}
      />
      {earlier.length > 0 && (
        <TrendChart
          values={[...earlier, result.best]}
          middle={median(earlier)}
          title={copy.trendTitle}
          format={(n) => `${Math.round(n * 10) / 10}`}
          whole
        />
      )}
    </div>
  );
};

const activity: ActivityModule<TrackingConfig, TrackingResult> = {
  parseConfig: () => ({ targets: 3, trials: 8 }),
  prepare: (config, previous) => {
    const last = measuresOf(previous).at(-1);
    return { ...config, targets: last === undefined ? config.targets : Math.max(1, last - 1) };
  },
  practiceConfig: () => ({ targets: 2, trials: 2 }),
  measure: (result) => result.best,
  pausedNote: copy.pausedNote,
  Stage,
  Results,
};
export default activity;
