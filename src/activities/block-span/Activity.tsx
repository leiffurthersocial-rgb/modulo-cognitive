"use client";

import type { ActivityModule, StageProps } from "@/activities/types";
import { blockSpan as copy } from "@/copy/en";
import type { SpanConfig, SpanResult } from "@/lib/span";
import { spanModule, spanStatus, useSpan } from "@/shell/span";
import { generatePath } from "./engine";

const TIMING = { leadMs: 600, onMs: 600, offMs: 400, feedbackMs: 1500 };
/** On a number pad 7 is top left, so each key sits where its square does. */
const PAD = [7, 8, 9, 4, 5, 6, 1, 2, 3];
const KEYS = {
  ...Object.fromEntries(PAD.map((pad, cell) => [cell, [`Digit${cell + 1}`, `Numpad${pad}`]])),
  erase: ["Backspace"],
};

function Stage(props: StageProps<SpanConfig, SpanResult>) {
  const { engine, pointerProps, act } = useSpan(props, TIMING, generatePath, KEYS);
  const { phase, entry } = engine;
  const recalling = phase === "recall";
  const entered = recalling || phase === "feedback" ? entry.length : 0;
  return (
    <div
      data-testid="span"
      data-phase={phase}
      className="mx-auto flex size-full flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
    >
      <p className="min-h-14 text-center text-soft" role="status">
        {spanStatus(engine, (s) => s.map((c) => c + 1).join(" "))}
      </p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <div className="grid size-[min(88vw,60dvh)] grid-cols-3 grid-rows-3 gap-[2%]">
          {Array.from({ length: 9 }, (_, cell) => (
            <button
              key={cell}
              type="button"
              aria-label={copy.cell(cell + 1)}
              aria-disabled={!recalling}
              data-testid="cell"
              data-lit={engine.shown === cell || undefined}
              onClick={(event) => event.detail === 0 && act(`${cell}`)}
              {...pointerProps(`${cell}`)}
              className="touch-none bg-empty text-small text-soft data-lit:bg-accent active:bg-edge aria-disabled:active:bg-empty"
            >
              <span className="hidden [@media(hover:hover)]:inline">{recalling ? cell + 1 : null}</span>
            </button>
          ))}
        </div>
      </div>
      {/* One mark per square of the path, filled as you answer. */}
      <div className="flex min-h-14 items-center gap-1.5" aria-hidden>
        {(recalling || phase === "feedback") &&
          engine.sequence.map((_, i) => (
            <span key={i} className={`size-3 border border-edge ${i < entered ? "border-ink bg-ink" : ""}`} />
          ))}
      </div>
      <button
        type="button"
        disabled={!recalling || entered === 0}
        onClick={() => act("erase")}
        className="min-h-12 px-4 font-medium prose-link disabled:invisible"
      >
        {copy.erase}
      </button>
    </div>
  );
}

const activity: ActivityModule<SpanConfig, SpanResult> = {
  ...spanModule(copy.unit),
  instructions: (config) => copy.instructions(config.backward),
  Stage,
};
export default activity;
