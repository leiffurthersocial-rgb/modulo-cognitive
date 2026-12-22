"use client";

import type { ActivityModule, StageProps } from "@/activities/types";
import { digitSpan as copy } from "@/copy/en";
import type { SpanConfig, SpanResult } from "@/lib/span";
import { spanModule, spanStatus, useSpan } from "@/shell/span";
import { generateDigits } from "./engine";

const TIMING = { leadMs: 600, onMs: 750, offMs: 250, feedbackMs: 1500 };
const KEYS = {
  ...Object.fromEntries(Array.from({ length: 10 }, (_, d) => [d, [`Digit${d}`, `Numpad${d}`]])),
  erase: ["Backspace"],
};

function Stage(props: StageProps<SpanConfig, SpanResult>) {
  const { engine, pointerProps, act } = useSpan(props, TIMING, generateDigits, KEYS);
  const recalling = engine.phase === "recall";
  const answering = recalling || engine.phase === "feedback";
  const key = (action: string, label: string, extra = "") => (
    <button
      key={action}
      type="button"
      disabled={!recalling}
      onClick={(event) => event.detail === 0 && act(action)}
      {...pointerProps(action)}
      className={`min-h-14 touch-none border border-edge text-lead font-semibold disabled:border-line disabled:text-soft sm:min-h-16 ${extra}`}
    >
      {label}
    </button>
  );
  return (
    <div
      data-testid="span"
      data-phase={engine.phase}
      className="mx-auto flex size-full max-w-sm flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
    >
      <p className="min-h-14 text-center text-soft" role="status">
        {spanStatus(engine, (s) => s.join(" "))}
      </p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        {answering ? (
          <p
            aria-label={copy.entry}
            className="flex min-h-10 flex-wrap justify-center gap-1.5 text-title font-semibold"
          >
            {engine.sequence.map((_, i) => (
              <span
                key={i}
                className={`grid size-8 place-items-center border-b-2 ${i < engine.entry.length ? "border-ink" : "border-line"}`}
              >
                {engine.entry[i]}
              </span>
            ))}
          </p>
        ) : (
          <p data-testid="digit" className="h-[1em] text-figure font-medium">
            {engine.shown}
          </p>
        )}
      </div>
      <div className="mt-6 grid w-full grid-cols-3 gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => key(`${d}`, `${d}`))}
        {key("0", "0", "col-start-2")}
        {key("erase", copy.erase, "!text-body")}
      </div>
    </div>
  );
}

const activity: ActivityModule<SpanConfig, SpanResult> = {
  ...spanModule(copy.unit),
  instructions: (config) => copy.instructions(config.backward),
  Stage,
};
export default activity;
