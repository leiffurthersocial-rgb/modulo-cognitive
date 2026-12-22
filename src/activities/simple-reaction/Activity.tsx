"use client";

import { useEffect, useRef } from "react";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { UnitPlot } from "@/components/UnitPlot";
import { inputNames, simpleReaction as copy } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { useStageInput } from "@/shell/useStageInput";
import {
  MISSES_BEFORE_PAUSE,
  ReactionEngine,
  type ReactionConfig,
  type ReactionResult,
} from "./engine";

const TRIAL_OPTIONS = [10, 20, 30] as const;
const PRACTICE_TRIALS = 3;

function Stage({ config, seed, running, keys, onPause, onFinish }: StageProps<ReactionConfig, ReactionResult>) {
  // The engine and the drawing live outside React: a render could land between
  // deciding to fill the square and painting it.
  const engine = useRef<ReactionEngine | null>(null);
  const target = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const progress = useRef<HTMLParagraphElement>(null);

  const draw = () => {
    const e = engine.current;
    if (!e || !target.current || !message.current || !progress.current) return;
    target.current.toggleAttribute("data-lit", e.phase === "lit");
    const o = e.outcome;
    message.current.textContent =
      o === null ? "" : o.kind === "hit" ? copy.ms(o.ms) : o.kind === "miss" ? copy.miss : copy.early;
    progress.current.textContent = o === null ? "" : copy.progress(e.times.length, config.trials);
  };

  const { pointerProps, inputUsed } = useStageInput(running, keys, (_, time) => {
    if (engine.current?.respond(time)) draw();
  });

  const latest = useRef({ draw, onPause, onFinish, inputUsed });
  useEffect(() => {
    latest.current = { draw, onPause, onFinish, inputUsed };
  });

  useEffect(() => {
    if (!running) return;
    engine.current ??= new ReactionEngine(config, seed);
    const e = engine.current;
    e.resume(performance.now());
    latest.current.draw();
    const stop = startFrameLoop((frameTime) => {
      if (!e.frame(frameTime)) return;
      latest.current.draw();
      if (e.phase === "done") {
        stop();
        latest.current.onFinish(e.result(), latest.current.inputUsed());
      } else if (e.missesInRow >= MISSES_BEFORE_PAUSE) {
        latest.current.onPause();
      }
    });
    return () => {
      stop();
      e.suspend();
    };
  }, [running, config, seed]);

  return (
    <div
      className="flex size-full touch-none flex-col items-center justify-center select-none"
      data-testid="stage"
      {...pointerProps("respond")}
    >
      <div
        role="img"
        aria-label={copy.stage}
        className="grid size-[min(72vw,52vh)] grid-cols-3 grid-rows-3 gap-[2%]"
      >
        {Array.from({ length: 9 }, (_, cell) =>
          cell === 4 ? (
            <div
              key={cell}
              ref={target}
              data-testid="target"
              className="border-2 border-edge data-lit:border-accent data-lit:bg-accent"
            />
          ) : (
            <div key={cell} className="bg-empty" />
          ),
        )}
      </div>
      <div className="h-20 text-center" role="status">
        <p ref={message} className="text-title font-semibold" />
        <p ref={progress} className="mt-1 text-small text-soft" />
      </div>
    </div>
  );
}

const Results: ActivityModule<ReactionConfig, ReactionResult>["Results"] = ({ result, input, previous }) => {
  // A keyboard and a touchscreen add different delays, so they never mix.
  const comparable = measuresOf(previous.filter((s) => s.input === input));
  const usual = median(comparable);
  const name = inputNames[input];
  return (
    <div className="space-y-12">
      <Figure value={`${Math.round(result.medianMs)}`} unit="ms" label={copy.medianOf(result.times.length)} />
      <Facts
        items={[
          { label: copy.spread, value: copy.range(result.q1Ms, result.q3Ms) },
          { label: copy.falseStarts, value: `${result.falseStarts}` },
          ...(result.misses > 0 ? [{ label: copy.misses, value: `${result.misses}` }] : []),
          ...(comparable.length > 0
            ? [{ label: copy.usual(name), value: copy.ms(usual) }]
            : []),
        ]}
      />
      <UnitPlot
        values={result.times}
        low={result.q1Ms}
        high={result.q3Ms}
        title={copy.chartTitle}
        summary={copy.chartSummary(result.times.map((t) => Math.round(t)).join(", "))}
        format={copy.ms}
      />
      {comparable.length > 0 && (
        <TrendChart
          values={[...comparable, result.medianMs]}
          middle={usual}
          title={copy.trendTitle(name)}
          format={copy.ms}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<ReactionConfig, ReactionResult> = {
  parseConfig: (stored) => {
    const trials = (stored as Partial<ReactionConfig> | undefined)?.trials;
    return { trials: TRIAL_OPTIONS.find((n) => n === trials) ?? 10 };
  },
  practiceConfig: () => ({ trials: PRACTICE_TRIALS }),
  timesReactions: true,
  measure: (result) => result.medianMs,
  Adjust: ({ config, onChange }) => (
    <Choice
      label={copy.trials}
      value={config.trials}
      options={TRIAL_OPTIONS.map((n) => ({ value: n as number, label: copy.trialOption(n) }))}
      onChange={(trials) => onChange({ trials })}
    />
  ),
  Stage,
  Results,
};

export default activity;
