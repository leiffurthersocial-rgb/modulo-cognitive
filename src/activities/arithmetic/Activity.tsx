"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { arithmetic as copy } from "@/copy/en";
import { clock } from "@/lib/format";
import { createRandom } from "@/lib/random";
import { measuresOf, type SessionRecord } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { KEYPAD_KEYS, Keypad } from "@/shell/Keypad";
import { useStageInput } from "@/shell/useStageInput";
import {
  ArithmeticEngine,
  MAX_LEVEL,
  OPERATIONS,
  makeProblem,
  type ArithmeticConfig,
  type ArithmeticResult,
  type Problem,
} from "./engine";

const show = ({ a, b, operation }: Problem) =>
  `${a.toLocaleString("en")} ${copy.signs[operation]} ${b.toLocaleString("en")}`;

/** The typeface draws its signs small, and here the sign is half the question. */
function Written({ a, b, operation }: Problem) {
  return (
    <>
      {a.toLocaleString("en")}
      <span className="mx-[0.35em] inline-block scale-170">{copy.signs[operation]}</span>
      {b.toLocaleString("en")}
    </>
  );
}

function Stage({ config, seed, running, onFinish }: StageProps<ArithmeticConfig, ArithmeticResult>) {
  const [engine] = useState(() => new ArithmeticEngine(config, seed));
  const [, redraw] = useState(0);
  const time = useRef<HTMLParagraphElement>(null);
  const act = (action: string, at: number) => {
    const changed = action === "submit" ? engine.submit(at) : action === "erase" ? engine.erase() : engine.type(action);
    if (changed) redraw((n) => n + 1);
  };
  const { pointerProps, inputUsed } = useStageInput(running, KEYPAD_KEYS, act);
  const latest = useRef({ onFinish, inputUsed });
  useEffect(() => {
    latest.current = { onFinish, inputUsed };
  });

  useEffect(() => {
    if (!running) return;
    let started = false;
    const stop = startFrameLoop((now) => {
      const changed = started ? engine.frame(now) : true;
      if (!started) {
        started = true;
        engine.resume(now);
      }
      if (time.current) time.current.textContent = clock(engine.remaining(now));
      if (!changed) return;
      if (engine.phase === "done") {
        stop();
        latest.current.onFinish(engine.result(), latest.current.inputUsed());
      } else redraw((n) => n + 1);
    });
    return () => {
      stop();
      engine.suspend();
    };
  }, [running, engine]);

  const { problem, phase, entry } = engine;
  return (
    <div
      data-testid="arithmetic"
      data-problem={`${problem.a} ${problem.operation} ${problem.b}`}
      data-phase={phase}
      className="mx-auto flex size-full max-w-md flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
    >
      <p ref={time} className="text-soft" />
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <div className="w-full text-center">
          <p
            className="text-display font-semibold whitespace-nowrap"
            aria-label={`${problem.a} ${copy.spoken[problem.operation]} ${problem.b}`}
          >
            <Written {...problem} />
          </p>
          <p
            aria-label={copy.answer}
            className="mx-auto mt-4 h-14 w-48 border-b-2 border-ink text-display font-semibold"
          >
            {entry}
          </p>
          <p role="status" className="mt-3 min-h-8 text-lead">
            {phase === "feedback" ? copy.wrong(problem.answer) : null}
          </p>
        </div>
      </div>
      <Keypad
        disabled={phase !== "asking"}
        pointerProps={pointerProps}
        act={(action) => act(action, performance.now())}
        erase={copy.erase}
        submit={copy.submit}
      />
    </div>
  );
}

const sameOperations = (config: ArithmeticConfig) => (s: SessionRecord) =>
  String((s.config as ArithmeticConfig).operations) === String(config.operations);

const Results: ActivityModule<ArithmeticConfig, ArithmeticResult>["Results"] = ({ result, config, previous }) => {
  const comparable = measuresOf(previous.filter(sameOperations(config)));
  // Always the same example for a level, so it can serve as a yardstick.
  const level = Math.round(result.level);
  const example = show(makeProblem(createRandom(level), config.operations[0]!, level));
  return (
    <div className="space-y-12">
      <div>
        <Figure value={`${result.level}`} unit="" label={copy.levelLabel} />
        <p className="mt-6 text-soft">{copy.example(example)}</p>
      </div>
      <Facts
        items={[
          { label: copy.correct, value: copy.outOf(result.correct, result.total) },
          ...(result.medianMs !== null ? [{ label: copy.median, value: copy.seconds(result.medianMs) }] : []),
          ...(comparable.length > 0 ? [{ label: copy.usual, value: `${median(comparable)}` }] : []),
        ]}
      />
      {comparable.length > 0 && (
        <TrendChart
          values={[...comparable, result.level]}
          middle={median(comparable)}
          title={copy.trendTitle}
          format={(n) => `${Math.round(n * 10) / 10}`}
          whole
        />
      )}
    </div>
  );
};

function Adjust({ config, onChange }: { config: ArithmeticConfig; onChange: (config: ArithmeticConfig) => void }) {
  const id = useId();
  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">{copy.operations}</legend>
        <div className="flex flex-wrap gap-x-8">
          {OPERATIONS.map((operation) => {
            const on = config.operations.includes(operation);
            return (
              <label key={operation} htmlFor={`${id}${operation}`} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  id={`${id}${operation}`}
                  type="checkbox"
                  className="size-5 accent-ink"
                  checked={on}
                  // One has to stay on.
                  disabled={on && config.operations.length === 1}
                  onChange={() =>
                    onChange({
                      ...config,
                      operations: OPERATIONS.filter((o) => (o === operation ? !on : config.operations.includes(o))),
                    })
                  }
                />
                {copy.names[operation]}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Choice
        label={copy.length}
        value={config.minutes}
        options={[1, 2, 5].map((n) => ({ value: n, label: `${n}` }))}
        onChange={(minutes) => onChange({ ...config, minutes })}
      />
    </>
  );
}

const activity: ActivityModule<ArithmeticConfig, ArithmeticResult> = {
  parseConfig: (stored) => {
    const s = (stored ?? {}) as Partial<ArithmeticConfig>;
    const operations = OPERATIONS.filter((o) => Array.isArray(s.operations) && s.operations.includes(o));
    return {
      operations: operations.length > 0 ? operations : ["add", "subtract"],
      minutes: [1, 2, 5].find((n) => n === s.minutes) ?? 2,
      level: 2,
    };
  },
  prepare: (config, previous) => {
    const last = measuresOf(previous.filter(sameOperations(config))).at(-1);
    return { ...config, level: last === undefined ? config.level : Math.min(MAX_LEVEL, Math.max(1, Math.floor(last) - 1)) };
  },
  practiceConfig: (config) => ({ ...config, minutes: 1 / 3, level: 1 }),
  measure: (result) => result.level,
  pausedNote: copy.pausedNote,
  Adjust,
  Stage,
  Results,
};
export default activity;
