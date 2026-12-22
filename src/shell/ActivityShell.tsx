"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import type { AnyActivityModule } from "@/activities/types";
import { Button, buttonStyles } from "@/components/Button";
import { shell as copy } from "@/copy/en";
import { unlockAudio } from "@/lib/audio";
import { newSeed } from "@/lib/random";
import type { DailyItem } from "@/lib/daily";
import { addSession, type InputSource, type SessionRecord } from "@/lib/sessions";
import { updateSettings, useSettings } from "@/lib/settings";
import { Countdown } from "./Countdown";
import {
  AdjustPanel,
  IntroText,
  SavingNote,
  TrainsButton,
  pageStyles,
  resolveKeys,
  useRunningAttribute,
  useScreenFocus,
  type Saving,
  type ShellMeta,
} from "./parts";
import { TodayBar, TodayNext, useToday } from "./Today";
import { takeStartRequest, useLoadedActivity } from "./useLoadedActivity";

type Mode = "practice" | "run";
type Gate = "countdown" | "open" | "paused";

type Screen =
  | { at: "intro" }
  | {
      at: "stage";
      mode: Mode;
      seed: number;
      gate: Gate;
      config: unknown;
      startedAt: number;
      startedClock: number;
    }
  | { at: "practiceDone" }
  | { at: "stopped"; mode: Mode }
  | { at: "results"; record: SessionRecord; saving: Saving };

/**
 * Everything around the task: introduction, practice, countdown, pause, quit,
 * saving and results. An activity supplies only its stage and its results.
 */
export function ActivityShell({
  meta,
  trains,
  all,
}: {
  meta: ShellMeta;
  trains: ReactNode;
  /** Every activity, to work out today's session. */
  all: readonly DailyItem[];
}) {
  const settings = useSettings();
  const [screen, setScreen] = useState<Screen>({ at: "intro" });
  const stored = settings.configs[meta.id];

  const begin = useCallback(
    (activity: AnyActivityModule, mode: Mode, earlier: SessionRecord[]) => {
      const chosen = activity.parseConfig(stored);
      const config = activity.prepare?.(chosen, earlier) ?? chosen;
      if (activity.needsSound?.(config)) unlockAudio();
      setScreen({
        at: "stage",
        mode,
        seed: newSeed(),
        gate: "countdown",
        config: mode === "practice" ? activity.practiceConfig(config) : config,
        startedAt: Date.now(),
        startedClock: performance.now(),
      });
    },
    [stored],
  );

  const { module: activity, failed, previous, remember } = useLoadedActivity<AnyActivityModule>(
    meta.id,
    (loaded, list) => {
      // The Start link on the home page skips the introduction once there is a
      // finished run, so the instructions are already familiar. A run with
      // sound still needs a tap on this page.
      if (!takeStartRequest() || list.length === 0) return;
      if (!loaded.needsSound?.(loaded.parseConfig(stored))) begin(loaded, "run", list);
    },
  );

  const config = useMemo(() => {
    const chosen = activity?.parseConfig(stored);
    return activity?.prepare?.(chosen, previous ?? []) ?? chosen;
  }, [activity, stored, previous]);
  const keys = useMemo(() => resolveKeys(meta, settings.bindings), [meta, settings.bindings]);
  const start = (mode: Mode) => activity && begin(activity, mode, previous ?? []);

  const setGate = useCallback((gate: Gate) => {
    setScreen((s) => (s.at === "stage" ? { ...s, gate } : s));
  }, []);
  const pause = useCallback(() => setGate("paused"), [setGate]);

  const finish = (result: unknown, input: InputSource) => {
    if (screen.at !== "stage" || !activity) return;
    if (screen.mode === "practice") {
      setScreen({ at: "practiceDone" });
      return;
    }
    const record: SessionRecord = {
      id: crypto.randomUUID(),
      version: 1,
      activity: meta.id,
      startedAt: screen.startedAt,
      durationMs: Math.round(performance.now() - screen.startedClock),
      input,
      config: screen.config,
      measure: activity.measure(result),
      result,
    };
    setScreen({ at: "results", record, saving: "saving" });
    const settle = (saving: Saving) =>
      setScreen((s) => (s.at === "results" && s.record === record ? { ...s, saving } : s));
    addSession(record).then(
      () => settle("saved"),
      () => settle("failed"),
    );
  };

  /** From here on, the run just finished is an earlier one. */
  const leaveResults = (record: SessionRecord) => {
    remember(record);
    if (activity) begin(activity, "run", [...(previous ?? []), record]);
  };

  // Hidden tabs lose their frames, so a run in one can't be scored.
  const gate = screen.at === "stage" ? screen.gate : null;
  useEffect(() => {
    if (gate !== "open" && gate !== "countdown") return;
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      setScreen((s) => {
        if (s.at !== "stage") return s;
        return s.gate === "open" ? { at: "stopped", mode: s.mode } : { ...s, gate: "paused" };
      });
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [gate]);

  useEffect(() => {
    if (gate === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat) return;
      event.preventDefault();
      setGate(gate === "paused" ? "countdown" : "paused");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gate, setGate]);

  const today = useToday(meta.id, all);
  useRunningAttribute(screen.at === "stage");
  const heading = useScreenFocus(screen.at);

  if (screen.at === "stage" && activity) {
    const { Stage } = activity;
    return (
      <div className="fixed inset-0 z-10 bg-surface">
        <div className={screen.gate === "open" ? "size-full" : "invisible size-full"}>
          <Stage
            key={screen.seed}
            config={screen.config}
            mode={screen.mode}
            seed={screen.seed}
            running={screen.gate === "open"}
            keys={keys}
            onPause={pause}
            onFinish={finish}
          />
        </div>
        {screen.gate === "countdown" && (
          <div className="absolute inset-0 grid place-items-center">
            <Countdown
              label={[
                screen.mode === "practice" ? copy.practiceLabel : null,
                activity.label?.(screen.config),
              ]}
              onDone={() => setGate("open")}
            />
          </div>
        )}
        {screen.gate === "paused" ? (
          <Paused
            note={activity.pausedNote ?? copy.pausedBody}
            onResume={() => setGate("countdown")}
            onQuit={() => setScreen({ at: "intro" })}
          />
        ) : (
          <button
            type="button"
            onClick={pause}
            className="absolute top-2 right-2 min-h-11 px-4 text-small text-soft"
          >
            {copy.pause}
          </button>
        )}
      </div>
    );
  }

  const familiar = previous !== null && previous.length > 0;
  return (
    <main id="content" className={pageStyles}>
      {screen.at === "intro" && (
        <>
          <TodayBar place={today} />
          <IntroText
            meta={meta}
            instructions={activity?.instructions?.(config) ?? meta.instructions}
            keys={keys}
            heading={heading}
          />
          <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button
              variant="primary"
              className="min-w-40"
              disabled={!previous}
              onClick={() => start(familiar ? "run" : "practice")}
            >
              {copy.start}
            </Button>
            {familiar && <Button onClick={() => start("practice")}>{copy.practise}</Button>}
          </div>
          <p className="mt-4 min-h-6 text-small text-soft" role="status">
            {failed ? copy.loadFailed : previous?.length === 0 ? copy.practiceNote : null}
          </p>
          <div className="mt-8 border-t border-line pt-4">
            <TrainsButton>{trains}</TrainsButton>
            {activity?.Adjust && (
              <AdjustPanel>
                <activity.Adjust
                  config={activity.parseConfig(stored)}
                  onChange={(next: unknown) =>
                    updateSettings({ configs: { ...settings.configs, [meta.id]: next } })
                  }
                />
              </AdjustPanel>
            )}
          </div>
        </>
      )}

      {screen.at === "practiceDone" && (
        <Message heading={heading} title={copy.practiceDone} body={copy.practiceDoneBody}>
          <Button variant="primary" onClick={() => start("run")}>
            {copy.startRun}
          </Button>
          <Button onClick={() => start("practice")}>{copy.again}</Button>
        </Message>
      )}

      {screen.at === "stopped" && (
        <Message heading={heading} title={copy.stopped} body={copy.stoppedBody}>
          <Button variant="primary" onClick={() => start(screen.mode)}>
            {copy.startAgain}
          </Button>
          <Button onClick={() => setScreen({ at: "intro" })}>{copy.back}</Button>
        </Message>
      )}

      {screen.at === "results" && activity && (
        <>
          <h1 ref={heading} tabIndex={-1} className="text-title font-semibold">
            {meta.name}
          </h1>
          <div className="mt-8">
            <activity.Results
              result={screen.record.result}
              config={screen.record.config}
              input={screen.record.input}
              previous={previous ?? []}
            />
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3">
            <TodayNext place={today} />
            <Button variant={today ? "secondary" : "primary"} onClick={() => leaveResults(screen.record)}>
              {copy.runAgain}
            </Button>
            <a href="/" className={buttonStyles.secondary}>
              {copy.allActivities}
            </a>
          </div>
          <SavingNote saving={screen.saving} />
          <div className="mt-8 border-t border-line pt-4">
            <TrainsButton>{trains}</TrainsButton>
            {activity.timesReactions && (
              <p className="mt-2 max-w-[60ch] text-small text-soft">{copy.lagNote}</p>
            )}
          </div>
        </>
      )}
    </main>
  );
}

function Message({
  heading,
  title,
  body,
  children,
}: {
  heading: Ref<HTMLHeadingElement>;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="text-display font-semibold">
        {title}
      </h1>
      <p className="mt-3 text-lead text-soft">{body}</p>
      <div className="mt-10 flex flex-wrap gap-4">{children}</div>
    </>
  );
}

function Paused({ note, onResume, onQuit }: { note: string; onResume: () => void; onQuit: () => void }) {
  const resume = useRef<HTMLButtonElement>(null);
  useEffect(() => resume.current?.focus(), []);
  return (
    <section aria-labelledby="paused-title" className="absolute inset-0 grid place-items-center px-5">
      <div className="max-w-md">
        <h1 id="paused-title" className="text-display font-semibold">
          {copy.paused}
        </h1>
        <p className="mt-3 text-soft">{note}</p>
        <div className="mt-8 flex gap-4">
          <button ref={resume} type="button" onClick={onResume} className={buttonStyles.primary}>
            {copy.resume}
          </button>
          <Button onClick={onQuit}>{copy.quit}</Button>
        </div>
        <p className="mt-4 text-small text-soft">{copy.quitNote}</p>
      </div>
    </section>
  );
}
