"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { wordPairs as copy } from "@/copy/en";
import { words } from "@/copy/words";
import { measuresOf, type SessionRecord } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { COUNTS, PairsEngine, type Pair, type PairsConfig, type PairsResult } from "./engine";

/** Sooner than this, asking again would test the last few minutes, not memory. */
const REVIEW_AFTER_MS = 6 * 3_600_000;

function dueForReview(previous: readonly SessionRecord[]): readonly Pair[] {
  const last = previous.at(-1);
  if (!last || Date.now() - last.startedAt < REVIEW_AFTER_MS) return [];
  return (last.result as Partial<PairsResult>).pairs ?? [];
}

function Stage({ config, seed, running, onFinish }: StageProps<PairsConfig, PairsResult>) {
  const [engine] = useState(() => new PairsEngine(config, words, seed));
  const [, redraw] = useState(0);
  const [entry, setEntry] = useState("");
  const [praise, setPraise] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const recalling = engine.phase === "review" || engine.phase === "recall";
  useEffect(() => {
    if (running && recalling) input.current?.focus();
  }, [running, recalling]);

  useEffect(() => {
    if (!running) return;
    let started = false;
    return startFrameLoop((now) => {
      if (!started) {
        started = true;
        engine.resume(now);
      } else if (engine.frame(now)) {
        setPraise(false);
        redraw((n) => n + 1);
      }
    });
  }, [running, engine]);

  const advance = () => {
    setEntry("");
    redraw((n) => n + 1);
    // Keeps an on-screen keyboard open from one pair to the next.
    input.current?.focus();
    if (engine.phase === "done") {
      onFinish(engine.result(), matchMedia("(pointer: coarse)").matches ? "touch" : "keyboard");
    }
  };
  const give = (text: string) => {
    const right = engine.answer(text, performance.now());
    if (right === null) return;
    setPraise(right);
    if (right) advance();
    else redraw((n) => n + 1);
  };
  const next = () => {
    if (engine.next(performance.now())) advance();
  };

  const { phase, correcting, current } = engine;
  if (phase === "done") return null;
  return (
    <div
      data-testid="pairs"
      data-phase={phase}
      className="mx-auto flex size-full max-w-2xl flex-col px-5 pt-14 sm:pt-[16dvh]"
    >
      <p className="flex justify-between gap-4 text-soft">
        <span>{copy.parts[phase]}</span>
        <span>{phase === "study" ? copy.studied(engine.studied + 1, engine.pairs.length) : copy.left(engine.left)}</span>
      </p>
      <p data-testid="cue" className="mt-6 text-display font-semibold">
        {current[0]}
      </p>
      {phase === "study" ? (
        <p data-testid="word" className="mt-2 text-display font-semibold">
          {current[1]}
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (correcting) next();
            else if (entry.trim() !== "") give(entry);
          }}
        >
          <label htmlFor={id} className="sr-only">
            {copy.answer}
          </label>
          <input
            ref={input}
            id={id}
            value={entry}
            readOnly={correcting}
            onChange={(event) => {
              setEntry(event.target.value);
              setPraise(false);
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            className="mt-2 h-16 w-full border-b-2 border-ink bg-transparent text-display font-semibold outline-none read-only:text-soft read-only:line-through"
          />
          <p role="status" className="mt-4 min-h-8 text-lead">
            {correcting ? (
              <>
                {copy.wrong} <span className="font-semibold">{current[1]}</span>
              </>
            ) : praise ? (
              copy.right
            ) : null}
          </p>
          <div className="mt-4 flex gap-4">
            <Button variant="primary" type="submit" className="min-w-32">
              {correcting ? copy.next : copy.check}
            </Button>
            {!correcting && <Button onClick={() => give("")}>{copy.dontKnow}</Button>}
          </div>
        </form>
      )}
    </div>
  );
}

const alike = (previous: SessionRecord[], { pairs }: PairsConfig) =>
  measuresOf(previous.filter((s) => (s.config as PairsConfig).pairs === pairs));

const Results: ActivityModule<PairsConfig, PairsResult>["Results"] = ({ result, config, previous }) => {
  const comparable = alike(previous, config);
  return (
    <div className="space-y-12">
      <Figure value={`${result.first}`} unit={copy.of(config.pairs)} label={copy.first} />
      <Facts
        items={[
          { label: copy.learned, value: copy.outOf(result.learned, config.pairs) },
          ...(result.review ? [{ label: copy.review, value: copy.outOf(result.review.right, result.review.total) }] : []),
          ...(comparable.length > 0 ? [{ label: copy.usual, value: `${median(comparable)}` }] : []),
        ]}
      />
      <div>
        <p className="max-w-[60ch] text-small text-soft">{copy.list}</p>
        <ul className="mt-3 max-w-md divide-y divide-line border-y border-line">
          {result.pairs.map(([cue, word]) => (
            <li key={cue} className="grid grid-cols-2 gap-4 py-2">
              <span>{cue}</span>
              <span className="font-semibold">{word}</span>
            </li>
          ))}
        </ul>
      </div>
      {comparable.length > 0 && (
        <TrendChart
          values={[...comparable, result.first]}
          middle={median(comparable)}
          title={copy.trendTitle(config.pairs)}
          format={(n) => `${Math.round(n * 10) / 10}`}
          whole
        />
      )}
    </div>
  );
};

const activity: ActivityModule<PairsConfig, PairsResult> = {
  parseConfig: (stored) => ({
    pairs: COUNTS.find((n) => n === (stored as Partial<PairsConfig> | undefined)?.pairs) ?? 8,
    review: [],
  }),
  prepare: (config, previous) => ({ ...config, review: dueForReview(previous) }),
  practiceConfig: () => ({ pairs: 2, review: [] }),
  instructions: (config) => copy.instructions(config.pairs, config.review.length),
  measure: (result) => result.first,
  pausedNote: copy.pausedNote,
  Adjust: ({ config, onChange }) => (
    <Choice<number>
      label={copy.count}
      value={config.pairs}
      options={COUNTS.map((n) => ({ value: n, label: `${n}` }))}
      onChange={(pairs) => onChange({ ...config, pairs })}
    />
  ),
  Stage,
  Results,
};
export default activity;
