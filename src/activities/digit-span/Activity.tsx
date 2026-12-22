"use client";

import type { ActivityModule, StageProps } from "@/activities/types";
import { digitSpan as copy } from "@/copy/en";
import type { SpanConfig, SpanResult } from "@/lib/span";
import { KEYPAD_KEYS, Keypad } from "@/shell/Keypad";
import { spanModule, spanStatus, useSpan } from "@/shell/span";
import { generateDigits } from "./engine";

const TIMING = { leadMs: 600, onMs: 750, offMs: 250, feedbackMs: 1500 };

function Stage(props: StageProps<SpanConfig, SpanResult>) {
  const { engine, pointerProps, act } = useSpan(props, TIMING, generateDigits, KEYPAD_KEYS);
  const recalling = engine.phase === "recall";
  const answering = recalling || engine.phase === "feedback";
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
      <Keypad disabled={!recalling} pointerProps={pointerProps} act={act} erase={copy.erase} />
    </div>
  );
}

const activity: ActivityModule<SpanConfig, SpanResult> = {
  ...spanModule(copy.unit),
  instructions: (config) => copy.instructions(config.backward),
  Stage,
};
export default activity;
