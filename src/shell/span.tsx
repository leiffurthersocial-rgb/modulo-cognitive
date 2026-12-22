"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { digitSpan as copy } from "@/copy/en";
import type { Random } from "@/lib/random";
import { measuresOf } from "@/lib/sessions";
import { SpanEngine, startLength, type SpanConfig, type SpanResult, type SpanTiming } from "@/lib/span";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { useStageInput } from "./useStageInput";

const FIRST_LENGTH = { forward: 4, backward: 3 };
const TRIALS = 10;

/** Runs a span engine inside a stage and redraws when it changes. */
export function useSpan(
  { config, seed, running, onFinish }: StageProps<SpanConfig, SpanResult>,
  timing: SpanTiming,
  generate: (random: Random, length: number) => number[],
  keys: Record<string, readonly string[]>,
) {
  const [engine] = useState(() => new SpanEngine(config, timing, generate, seed));
  const [, redraw] = useState(0);
  const act = (action: string, time: number) => {
    if (action === "erase" ? engine.erase() : engine.enter(Number(action), time)) redraw((n) => n + 1);
  };
  const { pointerProps, inputUsed } = useStageInput(running, keys, act);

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

  return { engine, pointerProps, act: (action: string) => act(action, performance.now()) };
}

export const directionOf = (config: SpanConfig) => (config.backward ? "backward" : "forward");

/** What the person should be doing now. */
export function spanStatus(engine: SpanEngine, spell: (sequence: number[]) => string): string {
  if (engine.phase === "recall") return copy.recall[directionOf(engine.config)];
  if (engine.phase !== "feedback") return copy.watch;
  return engine.trials.at(-1)!.correct ? copy.correct : copy.wrong(spell(engine.expected));
}

function SpanPlot({ trials }: { trials: SpanResult["trials"] }) {
  return (
    <figure className="max-w-xl">
      <div
        role="img"
        aria-label={copy.chartSummary(trials.map((t) => copy.chartItem(t.length, t.correct)).join(", "))}
        className="flex items-end gap-2 border-b border-line pb-1"
      >
        {trials.map((t, i) => (
          <div key={i} className="flex flex-1 flex-col-reverse items-center gap-1">
            <span className="text-small text-soft">{t.length}</span>
            {Array.from({ length: t.length }, (_, k) => (
              <span
                key={k}
                className={`h-2.5 w-full max-w-8 border ${t.correct ? "border-accent bg-accent" : "border-edge"}`}
              />
            ))}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-small text-soft">{copy.chartTitle}</figcaption>
    </figure>
  );
}

/** Everything the two span tasks share apart from what they show. */
export function spanModule(unit: string) {
  const Results: ActivityModule<SpanConfig, SpanResult>["Results"] = ({ result, config, previous }) => {
    const direction = directionOf(config);
    const comparable = measuresOf(previous.filter((s) => (s.config as SpanConfig).backward === config.backward));
    return (
      <div className="space-y-12">
        <Figure value={`${result.best}`} unit={unit} label={copy.best[direction]} />
        <Facts
          items={[
            {
              label: copy.right,
              value: copy.outOf(result.trials.filter((t) => t.correct).length, result.trials.length),
            },
            ...(comparable.length > 0
              ? [{ label: copy.usual, value: `${Math.round(median(comparable) * 10) / 10}` }]
              : []),
          ]}
        />
        <SpanPlot trials={result.trials} />
        {comparable.length > 0 && (
          <TrendChart
            values={[...comparable, result.best]}
            middle={median(comparable)}
            title={copy.trendTitle[direction]}
            format={(n) => `${Math.round(n * 10) / 10}`}
            whole
          />
        )}
      </div>
    );
  };

  return {
    parseConfig: (stored) => {
      const backward = (stored as Partial<SpanConfig> | undefined)?.backward === true;
      return { backward, start: FIRST_LENGTH[backward ? "backward" : "forward"], trials: TRIALS };
    },
    prepare: (config, previous) => ({
      ...config,
      start: startLength(
        measuresOf(previous.filter((s) => (s.config as SpanConfig).backward === config.backward)),
        config.start,
      ),
    }),
    practiceConfig: (config) => ({ ...config, start: 3, trials: 2 }),
    measure: (result) => result.best,
    label: (config) => copy.directions[directionOf(config)],
    pausedNote: copy.pausedNote,
    Adjust: ({ config, onChange }) => (
      <Choice
        label={copy.direction}
        value={config.backward}
        options={[
          { value: false, label: copy.directions.forward },
          { value: true, label: copy.directions.backward },
        ]}
        onChange={(backward) => onChange({ ...config, backward })}
      />
    ),
    Results,
  } satisfies Partial<ActivityModule<SpanConfig, SpanResult>>;
}
