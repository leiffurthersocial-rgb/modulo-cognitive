"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolModule } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { NumberField } from "@/components/NumberField";
import { breathing as copy } from "@/copy/en";
import { getAudio } from "@/lib/audio";
import { clock } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { useWakeLock } from "@/lib/useWakeLock";
import {
  breathAt,
  clampPattern,
  cycleMs,
  patternOf,
  sessionMs,
  type Breath,
  type BreathingConfig,
  type BreathingResult,
  type Pattern,
  type PatternName,
} from "./engine";

const MINUTES = [1, 3, 5, 10];
/** Ending sooner than this counts as a false start and isn't saved. */
const SHORTEST_MS = 30_000;
/** The empty square is this share of the full one. */
const SMALLEST = 0.3;
const [LOW, HIGH, LOUDNESS] = [150, 210, 0.09];

/** One tone that rises with the breath and fades out in every hold. */
function startTone(pattern: Pattern, elapsedMs: number, endMs: number): () => void {
  const audio = getAudio();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  gain.gain.value = 0;
  oscillator.frequency.value = LOW;
  oscillator.connect(gain).connect(audio.destination);
  const zero = audio.currentTime + 0.05 - elapsedMs / 1000;
  const [into, holdIn, out] = pattern;
  const first = Math.ceil(elapsedMs / cycleMs(pattern));
  for (let i = first; i < Math.round(endMs / cycleMs(pattern)); i += 1) {
    const start = zero + (i * cycleMs(pattern)) / 1000;
    for (const [at, length, from, to] of [
      [start, into, LOW, HIGH],
      [start + into + holdIn, out, HIGH, LOW],
    ] as const) {
      oscillator.frequency.setValueAtTime(from, at);
      oscillator.frequency.linearRampToValueAtTime(to, at + length);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(LOUDNESS, at + length * 0.4);
      gain.gain.linearRampToValueAtTime(0, at + length);
    }
  }
  oscillator.start();
  return () => oscillator.stop();
}

const Run: ToolModule<BreathingConfig, BreathingResult>["Run"] = ({ config, onFinish }) => {
  const square = useRef<HTMLDivElement>(null);
  const startedAt = useRef(0);
  const [phase, setPhase] = useState<Breath["phase"]>("in");
  const [seconds, setSeconds] = useState(0);
  useWakeLock();
  const finished = useRef(onFinish);
  useEffect(() => {
    finished.current = onFinish;
  });

  useEffect(() => {
    const pattern = patternOf(config);
    const end = sessionMs(config);
    const start = performance.now();
    startedAt.current = start;
    const audible = config.sound && getSettings().sound === "on";
    let silence = audible ? startTone(pattern, 0, end) : () => {};
    let over = false;
    const update = () => {
      if (over) return;
      const elapsed = performance.now() - start;
      if (elapsed >= end) {
        over = true;
        finished.current({ breathedMs: end, plannedMs: end, breaths: Math.round(end / cycleMs(pattern)) });
        return;
      }
      const breath = breathAt(pattern, elapsed);
      if (square.current) {
        square.current.style.transform = `scale(${SMALLEST + (1 - SMALLEST) * breath.fullness})`;
      }
      setPhase(breath.phase);
      setSeconds(Math.ceil(breath.remainingMs / 1000));
    };
    let frame = requestAnimationFrame(function loop() {
      update();
      frame = requestAnimationFrame(loop);
    });
    const interval = setInterval(update, 500);
    // Audio that the device paused has lost its place.
    const audio = audible ? getAudio() : null;
    let suspended = false;
    const onState = () => {
      if (audio!.state !== "running") suspended = true;
      else if (suspended && !over) {
        suspended = false;
        silence();
        silence = startTone(pattern, performance.now() - start, end);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && audio && audio.state !== "running") void audio.resume();
    };
    audio?.addEventListener("statechange", onState);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      over = true;
      silence();
      cancelAnimationFrame(frame);
      clearInterval(interval);
      audio?.removeEventListener("statechange", onState);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [config]);

  const stop = () => {
    const breathedMs = performance.now() - startedAt.current;
    onFinish(
      breathedMs < SHORTEST_MS
        ? null
        : { breathedMs, plannedMs: sessionMs(config), breaths: breathAt(patternOf(config), breathedMs).count },
    );
  };

  return (
    <div className="flex size-full flex-col items-center justify-center gap-10 px-5">
      <div className="grid size-[min(72vw,52dvh)] place-items-center border border-line">
        {/* With reduced motion the square stays put and the words lead. */}
        <div ref={square} data-testid="square" className="breath size-full bg-edge" />
      </div>
      <p className="flex items-baseline gap-3 text-title font-semibold">
        <span role="status">{copy.phases[phase]}</span>
        <span className="w-6 text-soft" aria-hidden>
          {seconds}
        </span>
      </p>
      <button type="button" className="min-h-11 px-4 text-small text-soft" onClick={stop}>
        {copy.end}
      </button>
    </div>
  );
};

const activity: ToolModule<BreathingConfig, BreathingResult> = {
  parseConfig: (stored) => {
    const s = (stored ?? {}) as Partial<BreathingConfig>;
    return {
      name: s.name === "box" || s.name === "custom" ? s.name : "even",
      custom: Array.isArray(s.custom) ? clampPattern(s.custom) : [4, 0, 6, 0],
      minutes: MINUTES.find((n) => n === s.minutes) ?? 3,
      sound: s.sound === true,
    };
  },
  sound: true,
  measure: (result) => result.breathedMs / 60_000,
  Setup: ({ config, onChange }) => (
    <>
      <Choice
        label={copy.pattern}
        value={config.name}
        options={(Object.keys(copy.patterns) as PatternName[]).map((value) => ({ value, label: copy.patterns[value] }))}
        onChange={(name) => onChange({ ...config, name })}
      >
        {config.name === "custom" && (
          <div className="mt-4 grid w-fit gap-3">
            {copy.parts.map((label, i) => (
              <NumberField
                key={i}
                label={label}
                value={config.custom[i]!}
                min={i % 2 ? 0 : 2}
                max={12}
                step={0.5}
                onChange={(n) => onChange({ ...config, custom: clampPattern(config.custom.map((old, k) => (k === i ? n : old))) })}
              />
            ))}
          </div>
        )}
      </Choice>
      <Choice
        label={copy.length}
        value={config.minutes}
        options={MINUTES.map((n) => ({ value: n, label: `${n}` }))}
        onChange={(minutes) => onChange({ ...config, minutes })}
      />
    </>
  ),
  Adjust: ({ config, onChange }) => (
    <Choice
      label={copy.sound}
      value={config.sound}
      options={[
        { value: false, label: copy.off },
        { value: true, label: copy.on },
      ]}
      onChange={(sound) => onChange({ ...config, sound })}
    />
  ),
  Run,
  Results: ({ result }) => (
    <div className="space-y-12">
      <div>
        <Figure value={clock(result.breathedMs)} unit="" label={copy.resultLabel} />
        {result.breathedMs < result.plannedMs && (
          <p className="mt-6 text-soft">{copy.early(clock(result.plannedMs))}</p>
        )}
      </div>
      <Facts items={[{ label: copy.breaths, value: `${result.breaths}` }]} />
    </div>
  ),
};
export default activity;
