"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { StageProps } from "@/activities/types";
import { trialStage as copy } from "@/copy/en";
import { startFrameLoop } from "@/lib/timing";
import { MISSES_BEFORE_PAUSE, TrialRunner, type Trial, type TrialRecord, type TrialTiming } from "@/lib/trials";
import { ResponseButton } from "./ResponseButton";
import { useStageInput } from "./useStageInput";

export interface TrialView<T> {
  trial: T;
  phase: "gap" | "open" | "feedback";
}

/**
 * The stage for every task that shows one thing and times one answer. The
 * activity says what to show and which buttons to offer.
 */
export function TrialStage<T extends Trial, Result>({
  stage,
  trials,
  timing,
  buttons,
  buttonStyle,
  render,
  verdict,
  toResult,
}: {
  stage: StageProps<unknown, Result>;
  trials: (seed: number) => T[];
  timing: TrialTiming;
  buttons: { action: string; label: ReactNode }[];
  buttonStyle?: string;
  /** Drawn in every phase, so it can keep its place while nothing is shown. */
  render: (view: TrialView<T>) => ReactNode;
  /** Shown after each practice trial. */
  verdict: (trial: T, record: TrialRecord) => string;
  toResult: (runner: TrialRunner<T>) => Result;
}) {
  const { mode, seed, running, onPause, onFinish } = stage;
  const [runner] = useState(() => new TrialRunner(trials(seed), timing, seed + 1));
  const [, redraw] = useState(0);
  // Each stimulus must be painted in the frame its time is taken from.
  const draw = () => flushSync(() => redraw((n) => n + 1));

  // Keys for buttons that aren't offered must do nothing.
  const offered = buttons.map((b) => b.action).join();
  const keys = useMemo(
    () => Object.fromEntries(Object.entries(stage.keys).filter(([action]) => offered.split(",").includes(action))),
    [stage.keys, offered],
  );
  const latest = useRef({ draw, finishIfDone: () => {} });
  const { pointerProps, inputUsed } = useStageInput(running, keys, (action, time) => {
    if (!runner.respond(action, time)) return;
    redraw((n) => n + 1);
    latest.current.finishIfDone();
  });
  const finishIfDone = () => {
    if (runner.phase === "done") onFinish(toResult(runner), inputUsed());
    else if (runner.missesInRow >= MISSES_BEFORE_PAUSE) onPause();
  };
  useEffect(() => {
    latest.current = { draw, finishIfDone };
  });

  useEffect(() => {
    if (!running) return;
    let started = false;
    const stop = startFrameLoop((now) => {
      if (!started) {
        started = true;
        runner.resume(now);
      } else if (!runner.frame(now)) return;
      if (runner.phase === "done") stop();
      else latest.current.draw();
      latest.current.finishIfDone();
    });
    return stop;
  }, [running, runner]);

  const { phase, trial, last, records } = runner;
  const view = trial && (phase === "gap" || phase === "open" || phase === "feedback") ? { trial, phase } : null;
  return (
    <div
      data-testid="stage"
      data-phase={phase}
      data-answer={phase === "open" ? (trial?.answer ?? "none") : undefined}
      className="mx-auto flex size-full max-w-3xl flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
    >
      <p className="text-small text-soft">{copy.progress(Math.min(records.length, runner.trials.length), runner.trials.length)}</p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">{view && render(view)}</div>
      <p className="min-h-14 text-center text-lead" role="status">
        {mode === "practice" && phase === "feedback" && trial && last ? verdict(trial, last) : null}
      </p>
      <div className="flex w-full gap-2 sm:gap-3">
        {buttons.map(({ action, label }) => (
          <ResponseButton
            key={action}
            keyCode={keys[action]}
            className={buttonStyle ?? "min-h-28"}
            onRespond={() => {
              if (runner.respond(action, performance.now())) redraw((n) => n + 1);
              finishIfDone();
            }}
            pointer={pointerProps(action)}
          >
            {label}
          </ResponseButton>
        ))}
      </div>
    </div>
  );
}
