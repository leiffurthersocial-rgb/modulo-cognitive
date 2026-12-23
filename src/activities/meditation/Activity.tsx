"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ToolModule } from "@/activities/types";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { Figure } from "@/components/Figure";
import { NumberField } from "@/components/NumberField";
import { bells, meditation as copy } from "@/copy/en";
import { getAudio, unlockAudio } from "@/lib/audio";
import { bellNames, strike, type BellName } from "@/lib/bells";
import { clock } from "@/lib/format";
import { getSettings, useSettings } from "@/lib/settings";
import { useWakeLock } from "@/lib/useWakeLock";
import { plannedMs, position, strikes, type MeditationConfig, type MeditationResult } from "./engine";

const PRESETS = [3, 5, 10, 15, 20, 30];
const WARMUPS = [0, 10, 30, 60];
const INTERVALS = [0, 1, 2, 5, 10];
/** Ending sooner than this counts as a false start and isn't saved. */
const SHORTEST_MS = 30_000;

const Run: ToolModule<MeditationConfig, MeditationResult>["Run"] = ({ config, onFinish }) => {
  // Wall-clock time, not performance.now(): that may stop while a device sleeps.
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const [ring, setRing] = useState(config.ring);
  const screenStaysOn = useWakeLock();
  const at = position(config, now - startedAt);

  const finished = useRef(onFinish);
  useEffect(() => {
    finished.current = onFinish;
  });

  useEffect(() => {
    let over = false;
    let cancel: (() => void)[] = [];
    const audible = getSettings().sound === "on";
    const total = config.warmupSeconds * 1000 + plannedMs(config);

    const check = () => {
      if (over) return;
      const time = Date.now();
      setNow(time);
      if (!position(config, time - startedAt).done) return;
      over = true;
      finished.current({ meditatedMs: plannedMs(config), plannedMs: plannedMs(config), completed: true, note: "" });
    };

    // Every bell is handed to the audio clock at once, which runs on time even
    // when the tab's own timers are slowed down.
    const schedule = () => {
      cancel.forEach((stop) => stop());
      cancel = [];
      const audio = getAudio();
      const since = Date.now() - startedAt;
      for (const { offset, bell } of audible ? strikes(config) : []) {
        if (offset >= since - 100) cancel.push(strike(bell, audio.currentTime + Math.max(0, offset - since) / 1000));
      }
      wakeAtEnd();
    };

    // A silent source whose end wakes the page without a timer. The audio clock
    // can run a little fast, so if it wakes too early it sets another.
    const wakeAtEnd = () => {
      const audio = getAudio();
      const marker = audio.createConstantSource();
      marker.offset.value = 0;
      marker.connect(audio.destination);
      marker.start();
      marker.stop(audio.currentTime + Math.max(0, total - (Date.now() - startedAt)) / 1000 + 0.02);
      marker.onended = () => {
        check();
        if (!over) wakeAtEnd();
      };
      cancel.push(() => {
        marker.onended = null;
        marker.stop();
      });
    };
    schedule();

    const audio = getAudio();
    let suspended = audio.state !== "running";
    // If the device paused the audio, its clock stood still and the bells are late.
    const onState = () => {
      if (audio.state !== "running") suspended = true;
      else if (suspended && !over) {
        suspended = false;
        schedule();
      }
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      check();
      if (!over && audio.state !== "running") void audio.resume();
    };
    audio.addEventListener("statechange", onState);
    document.addEventListener("visibilitychange", onVisible);
    const tick = setInterval(check, 500);
    return () => {
      // The end bell is ringing by now and should ring out.
      if (!over) cancel.forEach((stop) => stop());
      over = true;
      clearInterval(tick);
      audio.removeEventListener("statechange", onState);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [config, startedAt]);

  return (
    <div className="flex size-full flex-col items-center justify-center gap-10 px-5">
      <div
        className="grid size-[min(64vw,44dvh)] place-items-center"
        role="progressbar"
        aria-label={copy.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.floor(at.progress * 100)}
      >
        {at.settling ? (
          <p className="text-soft">{copy.settling}</p>
        ) : ring ? (
          <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
            <rect x="1.5" y="1.5" width="97" height="97" fill="none" className="stroke-empty" strokeWidth="1.5" />
            <path
              d="M50 1.5H98.5V98.5H1.5V1.5H50"
              fill="none"
              className="stroke-accent"
              strokeWidth="1.5"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - at.progress}
            />
          </svg>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-x-8 text-small text-soft">
        <button type="button" className="min-h-11" onClick={() => setRing(!ring)}>
          {ring ? copy.hideRing : copy.showRing}
        </button>
        <button
          type="button"
          className="min-h-11"
          onClick={() => {
            const { meditatedMs } = position(config, Date.now() - startedAt);
            onFinish(
              meditatedMs < SHORTEST_MS
                ? null
                : { meditatedMs, plannedMs: plannedMs(config), completed: false, note: "" },
            );
          }}
        >
          {copy.end}
        </button>
      </div>
      {!screenStaysOn && <p className="max-w-sm text-center text-small text-soft">{copy.noLock}</p>}
    </div>
  );
};

const Results: ToolModule<MeditationConfig, MeditationResult>["Results"] = ({ result, previous, onUpdate }) => {
  const id = useId();
  const { tracking } = useSettings();
  const [note, setNote] = useState(result.note);
  const notes = previous.filter((s) => (s.result as MeditationResult).note).slice(-3).reverse();
  return (
    <div className="space-y-12">
      <div>
        <Figure value={clock(result.meditatedMs)} unit="" label={copy.resultLabel} />
        {!result.completed && <p className="mt-6 text-soft">{copy.early(clock(result.plannedMs))}</p>}
      </div>
      {tracking === "on" && <form
        onSubmit={(event) => {
          event.preventDefault();
          onUpdate({ ...result, note: note.trim() });
        }}
      >
        <label htmlFor={id} className="font-semibold">
          {copy.note}
        </label>
        <p id={`${id}-hint`} className="text-small text-soft">
          {copy.noteHint}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <input
            id={id}
            aria-describedby={`${id}-hint`}
            maxLength={200}
            autoComplete="off"
            className="min-h-12 min-w-0 flex-[1_1_16rem] border border-edge bg-surface px-3"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <Button type="submit" disabled={note.trim() === result.note}>
            {copy.saveNote}
          </Button>
        </div>
      </form>}
      {notes.length > 0 && (
        <section>
          <h2 className="font-semibold">{copy.earlierNotes}</h2>
          <ul className="mt-3 space-y-2">
            {notes.map((s) => (
              <li key={s.id}>
                <span className="mr-4 text-soft">
                  {new Date(s.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </span>
                {(s.result as MeditationResult).note}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

function BellChoice({ label, value, onChange }: { label: string; value: BellName; onChange: (bell: BellName) => void }) {
  return (
    <Choice
      label={label}
      value={value}
      options={bellNames.map((name) => ({ value: name, label: bells.options[name] }))}
      onChange={(name) => {
        // Hearing it is the only way to choose.
        unlockAudio();
        strike(name, getAudio().currentTime + 0.05);
        onChange(name);
      }}
    />
  );
}

const oneOf = (options: readonly number[], value: unknown, fallback: number) =>
  options.find((n) => n === value) ?? fallback;
const bellOr = (value: unknown, fallback: BellName) => bellNames.find((n) => n === value) ?? fallback;

const activity: ToolModule<MeditationConfig, MeditationResult> = {
  parseConfig: (stored) => {
    const s = (stored ?? {}) as Partial<MeditationConfig>;
    return {
      minutes: Number.isInteger(s.minutes) && s.minutes! >= 1 && s.minutes! <= 180 ? s.minutes! : 5,
      warmupSeconds: oneOf(WARMUPS, s.warmupSeconds, 0),
      intervalMinutes: oneOf(INTERVALS, s.intervalMinutes, 0),
      startBell: bellOr(s.startBell, "bowl"),
      endBell: bellOr(s.endBell, "bowl"),
      ring: s.ring !== false,
    };
  },
  sound: true,
  measure: (result) => result.meditatedMs / 60_000,
  Setup: function Setup({ config, onChange }) {
    const [custom, setCustom] = useState(false);
    const other = custom || !PRESETS.includes(config.minutes);
    return (
      <Choice
        label={copy.length}
        value={other ? 0 : config.minutes}
        options={[...PRESETS.map((n) => ({ value: n, label: `${n}` })), { value: 0, label: copy.custom }]}
        onChange={(n) => {
          setCustom(n === 0);
          if (n !== 0) onChange({ ...config, minutes: n });
        }}
      >
        {other && (
          <div className="mt-4">
            <NumberField
              label={copy.customLabel}
              value={config.minutes}
              min={1}
              max={180}
              onChange={(minutes) => onChange({ ...config, minutes })}
            />
          </div>
        )}
      </Choice>
    );
  },
  Adjust: ({ config, onChange }) => (
    <>
      <Choice
        label={copy.warmup}
        value={config.warmupSeconds}
        options={WARMUPS.map((n) => ({ value: n, label: n === 0 ? copy.none : copy.seconds(n) }))}
        onChange={(warmupSeconds) => onChange({ ...config, warmupSeconds })}
      />
      <Choice
        label={copy.interval}
        value={config.intervalMinutes}
        options={INTERVALS.map((n) => ({ value: n, label: n === 0 ? copy.none : copy.minutes(n) }))}
        onChange={(intervalMinutes) => onChange({ ...config, intervalMinutes })}
      />
      <BellChoice label={copy.startBell} value={config.startBell} onChange={(startBell) => onChange({ ...config, startBell })} />
      <BellChoice label={copy.endBell} value={config.endBell} onChange={(endBell) => onChange({ ...config, endBell })} />
      <Choice
        label={copy.ring}
        value={config.ring}
        options={[
          { value: true, label: copy.show },
          { value: false, label: copy.hide },
        ]}
        onChange={(ring) => onChange({ ...config, ring })}
      />
    </>
  ),
  Run,
  Results,
};

export default activity;
