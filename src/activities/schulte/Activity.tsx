"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { inputNames, schulte as copy } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { useStageInput } from "@/shell/useStageInput";
import { SIZES, SchulteEngine, type SchulteConfig, type SchulteResult } from "./engine";

const KEYS = {
  up: ["ArrowUp"],
  down: ["ArrowDown"],
  left: ["ArrowLeft"],
  right: ["ArrowRight"],
  choose: ["Enter", "Space", "NumpadEnter"],
};

function Stage({ config: { size }, seed, running, onFinish }: StageProps<SchulteConfig, SchulteResult>) {
  const engine = useRef<SchulteEngine | null>(null);
  const attempt = useRef(0);
  const [view, setView] = useState<{ grid: number[]; next: number; wrong: number | null } | null>(null);
  /** The keyboard's place in the grid. Shown only once it is used. */
  const [cursor, setCursor] = useState<number | null>(null);

  const finish = useRef<(result: SchulteResult) => void>(() => {});
  const choose = (cell: number, time: number) => {
    const e = engine.current;
    if (!e?.choose(cell, time)) return;
    setView({ grid: e.grid, next: e.next, wrong: e.wrong });
    if (e.done) finish.current(e.result());
  };
  const act = (action: string, time: number) => {
    if (/^\d/.test(action)) return choose(Number(action), time);
    const at = cursor ?? 0;
    if (action === "choose") return cursor === null ? setCursor(at) : choose(at, time);
    if (cursor === null) return setCursor(at);
    const [x, y] = [at % size, Math.floor(at / size)];
    const dx = action === "left" ? -1 : action === "right" ? 1 : 0;
    const dy = action === "up" ? -1 : action === "down" ? 1 : 0;
    // Round the edge, which keeps every number within a few presses.
    setCursor(((y + dy + size) % size) * size + ((x + dx + size) % size));
  };
  const { pointerProps, inputUsed } = useStageInput(running, KEYS, act);
  useEffect(() => {
    finish.current = (result) => onFinish(result, inputUsed());
  });

  useEffect(() => {
    if (!running) return;
    const stop = startFrameLoop((now) => {
      stop();
      const e = new SchulteEngine(size, seed + attempt.current);
      attempt.current += 1;
      engine.current = e;
      flushSync(() => setView({ grid: e.grid, next: 1, wrong: null }));
      e.begin(now);
    });
    return stop;
  }, [running, size, seed]);

  return (
    <div className="mx-auto flex size-full flex-col items-center px-3 pt-14 pb-4 select-none">
      <p className="text-title font-semibold" data-testid="next">
        {view && view.next <= view.grid.length ? copy.next(view.next) : null}
      </p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <div
          role="group"
          aria-label={copy.grid}
          className="@container grid aspect-square w-full max-w-[76dvh] gap-px border border-edge bg-edge"
          style={{
            gridTemplate: `repeat(${size}, 1fr) / repeat(${size}, 1fr)`,
          }}
        >
          {view?.grid.map((n, cell) => (
            <button
              key={cell}
              type="button"
              tabIndex={-1}
              data-wrong={view.wrong === cell || undefined}
              onClick={(event) => event.detail === 0 && choose(cell, performance.now())}
              {...pointerProps(`${cell}`)}
              style={{ fontSize: `${36 / size}cqw` }}
              className={`touch-none bg-surface leading-none font-semibold data-wrong:line-through data-wrong:opacity-60 ${
                cursor === cell ? "relative z-1 outline-3 -outline-offset-3 outline-ink" : ""
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const Results: ActivityModule<SchulteConfig, SchulteResult>["Results"] = ({ result, config, input, previous }) => {
  // Arrow keys take far longer than taps, so they never share a chart.
  const comparable = measuresOf(
    previous.filter((s) => s.input === input && (s.config as SchulteConfig).size === config.size),
  );
  return (
    <div className="space-y-12">
      <Figure value={copy.value(result.totalMs)} unit="s" label={copy.total(result.size)} />
      <Facts
        items={[
          { label: copy.step, value: copy.seconds(result.medianStepMs / 1000) },
          { label: copy.mistakes, value: `${result.mistakes}` },
          ...(comparable.length > 0 ? [{ label: copy.usual, value: copy.seconds(median(comparable)) }] : []),
        ]}
      />
      {comparable.length > 0 && (
        <TrendChart
          values={[...comparable, result.totalMs / 1000]}
          middle={median(comparable)}
          title={copy.trendTitle(config.size, inputNames[input])}
          format={copy.seconds}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<SchulteConfig, SchulteResult> = {
  parseConfig: (stored) => ({
    size: SIZES.find((n) => n === (stored as Partial<SchulteConfig> | undefined)?.size) ?? 5,
  }),
  practiceConfig: () => ({ size: 3 }),
  measure: (result) => result.totalMs / 1000,
  label: ({ size }) => copy.sizeOption(size),
  pausedNote: copy.pausedNote,
  Adjust: ({ config, onChange }) => (
    <Choice
      label={copy.size}
      value={config.size}
      options={SIZES.map((n) => ({ value: n as number, label: copy.sizeOption(n) }))}
      onChange={(size) => onChange({ size })}
    />
  ),
  Stage,
  Results,
};
export default activity;
