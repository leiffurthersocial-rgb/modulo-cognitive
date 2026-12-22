"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ActionDef, ActivityMeta, AnyActivityModule } from "@/activities/types";
import { Button, buttonStyles } from "@/components/Button";
import { GlyphMark } from "@/components/Glyph";
import { Key } from "@/components/Key";
import { shell as copy, trainsPanel } from "@/copy/en";
import { keyLabel } from "@/lib/keys";
import { newSeed } from "@/lib/random";
import { addSession, listSessions, type InputSource, type SessionRecord } from "@/lib/sessions";
import { updateSettings, useSettings } from "@/lib/settings";
import { Countdown } from "./Countdown";

/** Only what the shell needs, so the long texts stay out of the page's data. */
export type ShellMeta = Pick<
  ActivityMeta,
  "id" | "name" | "description" | "glyph" | "instructions" | "actions"
>;

type Mode = "practice" | "run";
type Gate = "countdown" | "open" | "paused";
type Saving = "saving" | "saved" | "failed";

type Screen =
  | { at: "intro" }
  | { at: "stage"; mode: Mode; seed: number; gate: Gate; startedAt: number; startedClock: number }
  | { at: "practiceDone" }
  | { at: "stopped"; mode: Mode }
  | { at: "results"; result: unknown; input: InputSource; saving: Saving };

/**
 * Everything around the task: introduction, practice, countdown, pause, quit,
 * saving and results. An activity supplies only its stage and its results.
 */
export function ActivityShell({ meta, trains }: { meta: ShellMeta; trains: ReactNode }) {
  const settings = useSettings();
  const [module, setModule] = useState<AnyActivityModule | "failed" | null>(null);
  const [previous, setPrevious] = useState<SessionRecord[] | null>(null);
  const [screen, setScreen] = useState<Screen>({ at: "intro" });
  const panel = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const begin = useCallback((mode: Mode) => {
    setScreen({
      at: "stage",
      mode,
      seed: newSeed(),
      gate: "countdown",
      startedAt: Date.now(),
      startedClock: performance.now(),
    });
  }, []);

  useEffect(() => {
    let live = true;
    // One chunk per activity; only this activity's is ever requested.
    const loading: Promise<{ default: AnyActivityModule }> = import(
      `../activities/${meta.id}/Activity.tsx`
    );
    const history: Promise<SessionRecord[]> = listSessions(meta.id).catch(() => []);
    Promise.all([loading, history]).then(
      ([loaded, list]) => {
        if (!live) return;
        setModule(loaded.default);
        setPrevious(list);
        // The Start link on the home page skips the introduction once there is
        // a finished run, so the instructions are already familiar.
        if (window.location.hash !== "#start") return;
        window.history.replaceState(window.history.state, "", window.location.pathname);
        if (list.length > 0) begin("run");
      },
      () => live && setModule("failed"),
    );
    return () => {
      live = false;
    };
  }, [meta.id, begin]);

  const activity = module === "failed" ? null : module;
  const config = useMemo(
    () => activity?.parseConfig(settings.configs[meta.id]),
    [activity, settings.configs, meta.id],
  );
  const keys = useMemo(() => resolveKeys(meta, settings.bindings), [meta, settings.bindings]);
  const ready = activity !== null && previous !== null;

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
      config,
      measure: activity.measure(result),
      result,
    };
    setScreen({ at: "results", result, input, saving: "saving" });
    const settle = (saving: Saving) =>
      setScreen((s) => (s.at === "results" && s.result === result ? { ...s, saving } : s));
    addSession(record).then(
      () => settle("saved"),
      () => settle("failed"),
    );
  };

  /** Results compare with earlier runs, so refresh the list before the next one. */
  const runAgain = () => {
    listSessions(meta.id).then(setPrevious, () => {});
    begin("run");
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

  const running = screen.at === "stage";
  useEffect(() => {
    if (!running) return;
    document.documentElement.dataset.running = "";
    return () => {
      delete document.documentElement.dataset.running;
    };
  }, [running]);

  // Tell screen readers and the keyboard where they are after a change.
  const at = screen.at;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [at]);

  if (screen.at === "stage" && activity) {
    const { Stage } = activity;
    return (
      <div className="fixed inset-0 z-10 bg-surface">
        <div className={screen.gate === "open" ? "size-full" : "invisible size-full"}>
          <Stage
            key={screen.seed}
            config={screen.mode === "practice" ? activity.practiceConfig(config) : config}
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
              label={screen.mode === "practice" ? copy.practiceLabel : null}
              onDone={() => setGate("open")}
            />
          </div>
        )}
        {screen.gate === "paused" ? (
          <Paused onResume={() => setGate("countdown")} onQuit={() => setScreen({ at: "intro" })} />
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

  const trainsButton = (
    <Button variant="quiet" onClick={() => panel.current?.showModal()}>
      {trainsPanel.open}
    </Button>
  );

  return (
    <main id="content" className="mx-auto max-w-5xl *:max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-16">
      {screen.at === "intro" && (
        <>
          <GlyphMark glyph={meta.glyph} className="size-16 sm:size-20" />
          <h1 ref={heading} tabIndex={-1} className="mt-8 text-display font-semibold">
            {meta.name}
          </h1>
          <p className="mt-3 text-lead text-soft">{meta.description}</p>
          <ul className="mt-8 max-w-[56ch] space-y-2">
            {meta.instructions.map((line) => (
              <li key={line}>{withKeys(line, keys)}</li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button
              variant="primary"
              className="min-w-40"
              disabled={!ready}
              onClick={() => begin(previous?.length ? "run" : "practice")}
            >
              {copy.start}
            </Button>
            {previous !== null && previous.length > 0 && (
              <Button disabled={!ready} onClick={() => begin("practice")}>
                {copy.practise}
              </Button>
            )}
          </div>
          <p className="mt-4 min-h-6 text-small text-soft" role="status">
            {module === "failed" ? copy.loadFailed : previous?.length === 0 ? copy.practiceNote : null}
          </p>
          <div className="mt-8 border-t border-line pt-4">
            {trainsButton}
            {activity?.Adjust && (
              <details className="mt-2">
                <summary className="flex min-h-11 w-fit items-center font-medium prose-link">
                  {copy.adjust}
                </summary>
                <div className="py-4">
                  <activity.Adjust
                    config={config}
                    onChange={(next: unknown) =>
                      updateSettings({ configs: { ...settings.configs, [meta.id]: next } })
                    }
                  />
                </div>
              </details>
            )}
          </div>
        </>
      )}

      {screen.at === "practiceDone" && (
        <Message heading={heading} title={copy.practiceDone} body={copy.practiceDoneBody}>
          <Button variant="primary" onClick={() => begin("run")}>
            {copy.startRun}
          </Button>
          <Button onClick={() => begin("practice")}>{copy.again}</Button>
        </Message>
      )}

      {screen.at === "stopped" && (
        <Message heading={heading} title={copy.stopped} body={copy.stoppedBody}>
          <Button variant="primary" onClick={() => begin(screen.mode)}>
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
            <activity.Results result={screen.result} input={screen.input} previous={previous ?? []} />
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button variant="primary" onClick={runAgain}>
              {copy.runAgain}
            </Button>
            <a href="/" className={buttonStyles.secondary}>
              {copy.allActivities}
            </a>
          </div>
          <p className="mt-4 min-h-6 text-small text-soft" role="status">
            {{ saving: copy.saving, saved: copy.saved, failed: copy.notSaved }[screen.saving]}
          </p>
          <div className="mt-8 border-t border-line pt-4">
            {trainsButton}
            <p className="mt-2 max-w-[60ch] text-small text-soft">{copy.lagNote}</p>
          </div>
        </>
      )}

      <dialog
        ref={panel}
        aria-labelledby="trains-title"
        className="m-auto max-h-[90dvh] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto border border-edge bg-raised p-6 text-ink backdrop:bg-[#0009] sm:p-8"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className="mb-4 flex items-start justify-between gap-6">
          <h2 id="trains-title" className="text-title font-semibold">
            {trainsPanel.open}
          </h2>
          <Button variant="quiet" className="-mt-2" onClick={() => panel.current?.close()}>
            {trainsPanel.close}
          </Button>
        </div>
        {trains}
      </dialog>
    </main>
  );
}

export function resolveKeys(
  meta: { id: string; actions: readonly ActionDef[] },
  bindings: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(meta.actions.map((a) => [a.id, bindings[`${meta.id}.${a.id}`] ?? a.key]));
}

function withKeys(line: string, keys: Record<string, string>): ReactNode {
  return line
    .split(/\{(\w+)\}/)
    .map((part, i) => (i % 2 ? <Key key={i}>{keyLabel(keys[part] ?? part)}</Key> : part));
}

function Message({
  heading,
  title,
  body,
  children,
}: {
  heading: React.Ref<HTMLHeadingElement>;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="text-display font-semibold">
        {title}
      </h1>
      <p className="mt-3 max-w-[56ch] text-lead text-soft">{body}</p>
      <div className="mt-10 flex flex-wrap gap-4">{children}</div>
    </>
  );
}

function Paused({ onResume, onQuit }: { onResume: () => void; onQuit: () => void }) {
  const resume = useRef<HTMLButtonElement>(null);
  useEffect(() => resume.current?.focus(), []);
  return (
    <section aria-labelledby="paused-title" className="absolute inset-0 grid place-items-center px-5">
      <div className="max-w-md">
        <h1 id="paused-title" className="text-display font-semibold">
          {copy.paused}
        </h1>
        <p className="mt-3 text-soft">{copy.pausedBody}</p>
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
