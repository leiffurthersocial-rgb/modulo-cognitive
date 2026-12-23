"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { quickGlance as copy } from "@/copy/en";
import { measuresOf, type SessionRecord } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { ResponseButton } from "@/shell/ResponseButton";
import { useStageInput } from "@/shell/useStageInput";
import {
  CENTRES,
  DIRECTIONS,
  GlanceEngine,
  RINGS,
  startLevel,
  type Centre,
  type GlanceConfig,
  type GlanceResult,
} from "./engine";

const PLACE_KEYS = Object.fromEntries(
  Array.from({ length: DIRECTIONS }, (_, i) => [`${i + 1}`, [`Digit${i + 1}`, `Numpad${i + 1}`]]),
);
const FEEDBACK_MS = { practice: 1800, run: 1200 };

/** In a field 100 units wide. */
const RADII = [20, 31, 42];
const at = (direction: number, radius: number) => {
  const angle = (direction / DIRECTIONS) * 2 * Math.PI;
  return { x: 50 + Math.sin(angle) * radius, y: 50 - Math.cos(angle) * radius };
};
const PLACES = Array.from({ length: DIRECTIONS * RINGS }, (_, i) => ({
  direction: i % DIRECTIONS,
  ring: Math.floor(i / DIRECTIONS),
}));

function Mark({ x, y, size, className, turn = 0 }: { x: number; y: number; size: number; className: string; turn?: number }) {
  return (
    <rect
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}
      className={className}
    />
  );
}

function Shape({ centre, x = 50, y = 50, size = 9 }: { centre: Centre; x?: number; y?: number; size?: number }) {
  return <Mark x={x} y={y} size={size} turn={centre === "diamond" ? 45 : 0} className="fill-current" />;
}

function Picture({ engine }: { engine: GlanceEngine }) {
  const { phase, trial, config } = engine;
  if (phase === "wait") return <Mark x={50} y={50} size={1.6} className="fill-current" />;
  if (phase === "mask") {
    // Covers every place alike, so no after-image gives the answer away.
    return (
      <>
        <Shape centre="square" />
        <Shape centre="diamond" />
        {PLACES.map(({ direction, ring }) => {
          const p = at(direction, RADII[ring]!);
          return (
            <g key={`${direction}${ring}`}>
              <Mark {...p} size={6} className="fill-edge" />
              <Mark {...p} size={6} turn={45} className="fill-edge" />
            </g>
          );
        })}
      </>
    );
  }
  if (phase !== "show" && phase !== "feedback") return null;
  return (
    <>
      <Shape centre={trial.centre} />
      {PLACES.map(({ direction, ring }) => {
        const target = direction === trial.direction && ring === trial.ring;
        if (!target && (!config.clutter || phase === "feedback")) return null;
        return (
          <Mark
            key={`${direction}${ring}`}
            {...at(direction, RADII[ring]!)}
            size={target ? 6 : 5}
            className={target ? "fill-accent" : "fill-none stroke-soft"}
          />
        );
      })}
    </>
  );
}

function Stage({ config, mode, seed, running, keys, onFinish }: StageProps<GlanceConfig, GlanceResult>) {
  const [engine] = useState(() => new GlanceEngine(config, FEEDBACK_MS[mode], seed));
  const [, redraw] = useState(0);
  const act = (action: string, time: number) => {
    const changed = /^\d$/.test(action)
      ? engine.choosePlace(Number(action) - 1, time)
      : engine.chooseCentre(action as Centre);
    if (changed) redraw((n) => n + 1);
  };
  const allKeys = useMemo(() => ({ ...PLACE_KEYS, ...keys }), [keys]);
  const { pointerProps, inputUsed } = useStageInput(running, allKeys, act);
  const latest = useRef({ onFinish, inputUsed });
  useEffect(() => {
    latest.current = { onFinish, inputUsed };
  });

  useEffect(() => {
    if (!running) return;
    let started = false;
    const stop = startFrameLoop((now) => {
      if (!started) {
        started = true;
        engine.resume(now);
      } else if (!engine.frame(now)) return;
      if (engine.phase === "done") {
        stop();
        latest.current.onFinish(engine.result(), latest.current.inputUsed());
      } else flushSync(() => redraw((n) => n + 1));
    });
    return stop;
  }, [running, engine]);

  const { phase, trial, records } = engine;
  const last = records.at(-1);
  return (
    <div
      data-testid="glance"
      data-phase={phase}
      data-answer={`${trial.centre} ${trial.direction + 1}`}
      className="mx-auto flex size-full max-w-3xl flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
    >
      <p className="text-small text-soft">{copy.progress(records.length, config.trials)}</p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <div className="relative aspect-square w-full max-w-[58dvh]">
          <svg viewBox="0 0 100 100" role="img" aria-label={copy.field} className="absolute inset-0 size-full text-ink">
            <Picture engine={engine} />
          </svg>
          {phase === "place" &&
            Array.from({ length: DIRECTIONS }, (_, i) => {
              const { x, y } = at(i, RADII[2]!);
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={copy.place(i + 1)}
                  onClick={(event) => event.detail === 0 && act(`${i + 1}`, performance.now())}
                  {...pointerProps(`${i + 1}`)}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="absolute size-14 -translate-1/2 touch-none border border-edge bg-surface text-lead font-semibold sm:size-18"
                >
                  {i + 1}
                </button>
              );
            })}
        </div>
      </div>
      <p className="flex min-h-14 items-center text-center text-lead" role="status">
        {phase === "wait" || phase === "show" || phase === "mask"
          ? copy.look
          : phase === "centre"
            ? copy.askCentre
            : phase === "place"
              ? copy.askPlace
              : last?.correct
                ? copy.right
                : copy.wrong(trial.centre, trial.direction + 1)}
      </p>
      <div className={`flex w-full gap-2 sm:gap-3 ${phase === "centre" ? "" : "invisible"}`}>
        {CENTRES.map((centre) => (
          <ResponseButton
            key={centre}
            keyCode={keys[centre]}
            className="min-h-24"
            onRespond={() => act(centre, performance.now())}
            pointer={pointerProps(centre)}
          >
            <svg viewBox="0 0 14 14" className="size-9" aria-hidden>
              <Shape centre={centre} x={7} y={7} />
            </svg>
            <span className="sr-only">{copy.actions[centre]}</span>
          </ResponseButton>
        ))}
      </div>
    </div>
  );
}

const alike = (previous: SessionRecord[], { clutter }: GlanceConfig) =>
  measuresOf(previous.filter((s) => (s.config as GlanceConfig).clutter === clutter));

const Results: ActivityModule<GlanceConfig, GlanceResult>["Results"] = ({ result, config, previous }) => {
  const comparable = alike(previous, config);
  return (
    <div className="space-y-12">
      <div>
        <Figure value={`${Math.round(result.thresholdMs)}`} unit="ms" label={copy.figure} />
        <p className="mt-6 max-w-[60ch] text-soft">{copy.screenNote}</p>
      </div>
      <Facts
        items={[
          { label: copy.centre, value: copy.outOf(result.centreRight, result.total) },
          { label: copy.around, value: copy.outOf(result.placeRight, result.total) },
          ...(comparable.length > 0 ? [{ label: copy.usual, value: copy.ms(median(comparable)) }] : []),
        ]}
      />
      {comparable.length > 0 && (
        <TrendChart
          values={[...comparable, result.thresholdMs]}
          middle={median(comparable)}
          title={copy.trendTitle(config.clutter)}
          format={copy.ms}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<GlanceConfig, GlanceResult> = {
  parseConfig: (stored) => ({
    clutter: (stored as Partial<GlanceConfig> | undefined)?.clutter === true,
    trials: 24,
    level: startLevel(undefined),
  }),
  prepare: (config, previous) => ({ ...config, level: startLevel(alike(previous, config).at(-1)) }),
  practiceConfig: (config) => ({ ...config, trials: 5, level: 1 }),
  measure: (result) => result.thresholdMs,
  Adjust: ({ config, onChange }) => (
    <Choice
      label={copy.clutter}
      value={config.clutter}
      options={[
        { value: false, label: copy.clutterOff },
        { value: true, label: copy.clutterOn },
      ]}
      onChange={(clutter) => onChange({ ...config, clutter })}
    />
  ),
  Stage,
  Results,
};
export default activity;
