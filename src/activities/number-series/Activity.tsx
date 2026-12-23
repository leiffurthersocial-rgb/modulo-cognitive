"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Button } from "@/components/Button";
import { Facts, Figure } from "@/components/Figure";
import { Key } from "@/components/Key";
import { TrendChart } from "@/components/TrendChart";
import { numberSeries as copy } from "@/copy/en";
import { keyLabel } from "@/lib/keys";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { KEYPAD_KEYS, Keypad } from "@/shell/Keypad";
import { useStageInput } from "@/shell/useStageInput";
import { MAX_LEVEL, SeriesEngine, type Rule, type SeriesConfig, type SeriesResult } from "./engine";

function explain(rule: Rule): string {
  const say = copy.rules;
  switch (rule.kind) {
    case "alternate":
      return say.alternate(rule.up, rule.down);
    case "timesPlus":
      return say.timesPlus(rule.by, rule.plus);
    case "timesMinus":
      return say.timesMinus(rule.by, rule.minus);
    case "woven":
      return say.woven(rule.first, -rule.second);
    case "sum":
    case "doubling":
      return say[rule.kind];
    default:
      return say[rule.kind](rule.by);
  }
}

function Stage({ config, seed, running, keys, onFinish }: StageProps<SeriesConfig, SeriesResult>) {
  const [engine] = useState(() => new SeriesEngine(config, seed));
  const [, redraw] = useState(0);
  const latest = useRef<() => void>(() => {});
  const act = (action: string, time: number) => {
    const changed =
      action === "submit"
        ? engine.submit(time)
        : action === "erase"
          ? engine.erase()
          : action === "skip"
            ? engine.giveUp(time)
            : engine.type(action);
    if (!changed) return;
    redraw((n) => n + 1);
    latest.current();
  };
  const allKeys = useMemo(() => ({ ...KEYPAD_KEYS, ...keys }), [keys]);
  const { pointerProps, inputUsed } = useStageInput(running, allKeys, act);
  useEffect(() => {
    latest.current = () => {
      if (engine.phase === "done") onFinish(engine.result(), inputUsed());
    };
  });
  useEffect(() => {
    if (!running) return;
    engine.resume(performance.now());
    return () => engine.suspend(performance.now());
  }, [running, engine]);

  const { series, phase, entry, answered } = engine;
  const wrong = phase === "feedback";
  return (
    <div
      data-testid="series"
      data-phase={phase}
      data-answer={series.answer}
      className="mx-auto flex size-full max-w-2xl flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
    >
      <p className="text-small text-soft">{copy.progress(answered.length, config.problems)}</p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <div className="w-full text-center">
          <p
            aria-label={copy.spoken(series.terms)}
            className="flex flex-wrap justify-center gap-x-[0.7em] text-title font-semibold sm:text-display"
          >
            {series.terms.map((n, i) => (
              <span key={i}>{n}</span>
            ))}
          </p>
          <p
            aria-label={copy.answer}
            className={`mx-auto mt-4 h-14 w-40 border-b-2 border-ink text-display font-semibold ${wrong ? "line-through opacity-60" : ""}`}
          >
            {entry}
          </p>
          <p role="status" className="mx-auto mt-3 min-h-14 max-w-md">
            {wrong && (
              <>
                <span className="font-semibold">{copy.wrong(series.answer)}</span> {explain(series.rule)}
              </>
            )}
          </p>
        </div>
      </div>
      <Button
        className="w-full max-w-md"
        onClick={(event) => event.detail === 0 && act(wrong ? "submit" : "skip", performance.now())}
        {...pointerProps(wrong ? "submit" : "skip")}
      >
        {wrong ? copy.next : copy.actions.skip}
        <span className="hidden text-small font-normal [@media(hover:hover)]:inline">
          <Key>{wrong ? copy.submit : keyLabel(keys.skip!)}</Key>
        </span>
      </Button>
      <div className="w-full max-w-md">
        <Keypad
          disabled={wrong}
          pointerProps={pointerProps}
          act={(action) => act(action, performance.now())}
          erase={copy.erase}
          submit={copy.submit}
        />
      </div>
    </div>
  );
}

const Results: ActivityModule<SeriesConfig, SeriesResult>["Results"] = ({ result, previous }) => {
  const earlier = measuresOf(previous);
  return (
    <div className="space-y-12">
      <Figure value={`${result.level}`} unit="" label={copy.levelLabel} />
      <Facts
        items={[
          { label: copy.correct, value: copy.outOf(result.correct, result.total) },
          ...(result.medianMs !== null ? [{ label: copy.median, value: copy.seconds(result.medianMs) }] : []),
          ...(earlier.length > 0 ? [{ label: copy.usual, value: `${median(earlier)}` }] : []),
        ]}
      />
      {earlier.length > 0 && (
        <TrendChart
          values={[...earlier, result.level]}
          middle={median(earlier)}
          title={copy.trendTitle}
          format={(n) => `${Math.round(n * 10) / 10}`}
          whole
        />
      )}
    </div>
  );
};

const activity: ActivityModule<SeriesConfig, SeriesResult> = {
  parseConfig: () => ({ problems: 12, level: 1 }),
  prepare: (config, previous) => {
    const last = measuresOf(previous).at(-1);
    return last === undefined ? config : { ...config, level: Math.min(MAX_LEVEL, Math.max(1, Math.floor(last) - 1)) };
  },
  practiceConfig: () => ({ problems: 2, level: 1 }),
  measure: (result) => result.level,
  pausedNote: copy.pausedNote,
  Stage,
  Results,
};
export default activity;
