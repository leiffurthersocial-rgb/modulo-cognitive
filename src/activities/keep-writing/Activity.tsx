"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ToolModule } from "@/activities/types";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { keepWriting as copy } from "@/copy/en";
import { prompts } from "@/copy/prompts";
import { clock } from "@/lib/format";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { eventTime } from "@/lib/timing";
import {
  WritingEngine,
  countWords,
  isRefused,
  isTyping,
  type WritingConfig,
  type WritingPhase,
  type WritingResult,
} from "./engine";

const MINUTES = [3, 5, 10, 20];
const WORDS = [150, 300, 500, 1000];
const IDLE = [3, 5, 8];

const textStyles = "px-5 py-4 text-lead leading-8 sm:px-8";

const Run: ToolModule<WritingConfig, WritingResult>["Run"] = ({ config, onFinish }) => {
  const [engine] = useState(() => new WritingEngine(config));
  const field = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<WritingPhase>("ready");
  const [progress, setProgress] = useState("");
  const [warn, setWarn] = useState(false);
  const [kept, setKept] = useState(false);
  const [message, setMessage] = useState("");
  const [line, setLine] = useState(0);
  const [prompt, setPrompt] = useState(() =>
    config.prompt ? Math.floor(Math.random() * prompts.length) : null,
  );
  const lastTyped = useRef(0);

  const finished = useRef(onFinish);
  useEffect(() => {
    finished.current = onFinish;
  });

  // One loop decides everything, from times alone. The interval keeps it going
  // in a hidden tab, where there are no frames.
  useEffect(() => {
    let over = false;
    const update = () => {
      if (over) return;
      const now = performance.now();
      const next = engine.tick(now);
      const text = field.current;
      if (next === "erased") {
        over = true;
        // Emptied before the field goes, so nothing of it lingers in the page.
        if (text) text.value = "";
        if (mirror.current) mirror.current.textContent = "";
        finished.current({ words: engine.words, writingMs: Math.round(engine.elapsed(now)), reached: false });
        return;
      }
      const danger = engine.danger(now);
      if (text) text.style.opacity = next === "locked" ? "0.35" : String(1 - danger);
      setPhase(next);
      setWarn(danger > 0.4);
      setProgress(
        next === "locked"
          ? copy.locked(Math.ceil(engine.lockRemaining(now) / 1000))
          : next === "safe"
            ? copy.safe
            : config.goal.kind === "time"
              ? copy.timeLeft(clock(config.goal.minutes * 60_000 - engine.elapsed(now)))
              : copy.wordsLeft(engine.words, config.goal.words),
      );
    };
    let frame = requestAnimationFrame(function loop() {
      update();
      frame = requestAnimationFrame(loop);
    });
    const interval = setInterval(update, 250);
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      clearInterval(interval);
    };
  }, [engine, config]);

  useEffect(() => {
    const text = field.current;
    if (!text) return;
    text.focus();
    // React has no event for the native beforeinput, which is what says how
    // the text is about to change.
    const before = (event: InputEvent) => {
      if (engine.phase !== "safe" && isRefused(event.inputType)) event.preventDefault();
    };
    const after = (event: Event) => {
      const now = eventTime(event);
      const words = countWords(text.value);
      const typed = isTyping((event as InputEvent).inputType);
      if (typed) {
        engine.type(now, words);
        lastTyped.current = now;
      } else {
        engine.recount(words);
      }
      setKept(false);
      setMessage("");
    };
    // A key held down must not keep the text alive. Deleting may repeat.
    const held = (event: KeyboardEvent) => {
      if (event.repeat && !event.isComposing && (event.key.length === 1 || event.key === "Enter")) {
        event.preventDefault();
      }
    };
    text.addEventListener("beforeinput", before);
    text.addEventListener("input", after);
    text.addEventListener("keydown", held);
    return () => {
      text.removeEventListener("beforeinput", before);
      text.removeEventListener("input", after);
      text.removeEventListener("keydown", held);
    };
  }, [engine]);

  // Blind mode: a hidden copy with the same wrapping says where the caret's line is.
  const { blind } = config;
  useEffect(() => {
    const text = field.current;
    const copyOf = mirror.current;
    if (!blind || !text || !copyOf) return;
    const locate = () => {
      const marker = document.createElement("span");
      marker.textContent = "\u200b";
      // As tall as the line, so its top is the top of the line.
      marker.style.cssText = "display:inline-block;height:2rem;vertical-align:top";
      copyOf.replaceChildren(text.value.slice(0, text.selectionEnd), marker);
      copyOf.style.width = `${text.clientWidth}px`;
      setLine(marker.offsetTop - text.scrollTop);
      copyOf.textContent = "";
    };
    locate();
    const events = ["input", "scroll", "keyup", "pointerup"] as const;
    events.forEach((name) => text.addEventListener(name, locate));
    window.addEventListener("resize", locate);
    return () => {
      events.forEach((name) => text.removeEventListener(name, locate));
      window.removeEventListener("resize", locate);
    };
  }, [blind]);

  // The on-screen keyboard covers part of the page without resizing it.
  const [visible, setVisible] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const measure = () => setVisible({ height: viewport.height, top: viewport.offsetTop });
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, []);

  const atRisk = phase === "safe" && !kept;
  useEffect(() => {
    if (!atRisk) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [atRisk]);

  const keep = async () => {
    try {
      await navigator.clipboard.writeText(field.current!.value);
      setKept(true);
      setMessage(copy.copied);
    } catch {
      field.current?.select();
      setMessage(copy.copyFailed);
    }
  };
  const download = (kind: "txt" | "md") => {
    const type = kind === "md" ? "text/markdown" : "text/plain";
    const url = URL.createObjectURL(new Blob([field.current!.value], { type: `${type};charset=utf-8` }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${copy.fileName}.${kind}`;
    link.click();
    // Later, because some browsers read the file only after this returns.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setKept(true);
  };
  const finish = () => {
    if (field.current) field.current.value = "";
    onFinish({
      words: engine.words,
      writingMs: Math.round(engine.elapsed(Math.max(lastTyped.current, engine.goalAt))),
      reached: true,
    });
  };

  const small = "min-h-11 px-2 font-medium prose-link sm:px-3";
  return (
    <div
      className="absolute inset-x-0 flex flex-col"
      style={visible ? { height: visible.height, top: visible.top } : { height: "100%" }}
    >
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-4 px-3 pt-2 sm:px-5">
        <p className="px-2 text-soft sm:px-3" data-testid="progress">
          {progress}
        </p>
        {phase !== "safe" && (
          <button
            type="button"
            className={small}
            onClick={() => {
              if (field.current) field.current.value = "";
              onFinish(null);
            }}
          >
            {phase === "ready" ? copy.leave : copy.quit}
          </button>
        )}
      </div>
      <p className="sr-only" role="alert">
        {warn ? copy.warning : phase === "safe" ? copy.safe : null}
      </p>
      {prompt !== null && (
        <div className="mx-auto w-full max-w-3xl px-5 pt-2 sm:px-8">
          <p className="text-lead font-semibold">{prompts[prompt]}</p>
          {phase === "ready" && (
            <button
              type="button"
              className="min-h-11 text-small prose-link"
              onClick={() => {
                setPrompt((p) => ((p ?? 0) + 1 + Math.floor(Math.random() * (prompts.length - 1))) % prompts.length);
                field.current?.focus();
              }}
            >
              {copy.anotherPrompt}
            </button>
          )}
        </div>
      )}
      <div className="relative mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-hidden">
        <textarea
          ref={field}
          aria-label={copy.field}
          placeholder={copy.placeholder}
          readOnly={phase === "locked"}
          autoComplete="off"
          spellCheck={false}
          data-gramm="false"
          data-lt-active="false"
          className={`${textStyles} block size-full resize-none bg-transparent outline-none placeholder:text-soft`}
        />
        {config.blind && (
          <>
            <div
              ref={mirror}
              aria-hidden
              className={`${textStyles} invisible absolute top-0 left-0 break-words whitespace-pre-wrap`}
            />
            {phase !== "safe" && (
              <div aria-hidden data-testid="blind" style={{ "--line": `${line}px` } as CSSProperties}>
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[max(0px,var(--line))] backdrop-blur-[7px]" />
                <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--line)+2rem)] bottom-0 backdrop-blur-[7px]" />
              </div>
            )}
          </>
        )}
      </div>
      {phase === "safe" && (
        <div className="mx-auto w-full max-w-3xl border-t border-line px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <div className="flex flex-wrap items-center gap-x-2">
            <button type="button" className={small} onClick={keep}>
              {copy.copy}
            </button>
            <button type="button" className={small} onClick={() => download("txt")}>
              {copy.download("txt")}
            </button>
            <button type="button" className={small} onClick={() => download("md")}>
              {copy.download("md")}
            </button>
            <Button variant={kept ? "primary" : "secondary"} className="sm:ml-auto" onClick={finish}>
              {kept ? copy.finish : copy.discard}
            </Button>
          </div>
          <p role="status" className="min-h-6 px-3 text-small text-soft">
            {message}
          </p>
        </div>
      )}
    </div>
  );
};

const Results: ToolModule<WritingConfig, WritingResult>["Results"] = ({ result, previous }) => {
  const earlier = measuresOf(previous);
  const minutes = result.writingMs / 60_000;
  return (
    <div className="space-y-12">
      <div>
        <Figure value={`${result.words}`} unit="" label={copy.resultWords} />
        <p className="mt-6 text-lead">{result.reached ? copy.reached : copy.erased}</p>
      </div>
      <Facts
        items={[
          { label: copy.time, value: clock(result.writingMs) },
          // Under half a minute the pace is mostly noise.
          ...(minutes >= 0.5 ? [{ label: copy.pace, value: `${Math.round(result.words / minutes)}` }] : []),
        ]}
      />
      {earlier.length > 0 && (
        <TrendChart
          values={[...earlier, result.words]}
          middle={median(earlier)}
          title={copy.trendTitle}
          format={(n) => `${Math.round(n)}`}
          whole
        />
      )}
    </div>
  );
};

const activity: ToolModule<WritingConfig, WritingResult> = {
  parseConfig: (stored) => {
    const s = (stored ?? {}) as Partial<WritingConfig>;
    const goal = s.goal;
    return {
      goal:
        goal?.kind === "words" && WORDS.includes(goal.words)
          ? goal
          : goal?.kind === "time" && MINUTES.includes(goal.minutes)
            ? goal
            : { kind: "time", minutes: 5 },
      idleSeconds: IDLE.includes(s.idleSeconds!) ? s.idleSeconds! : 5,
      gentle: s.gentle === true,
      blind: s.blind === true,
      prompt: s.prompt === true,
    };
  },
  measure: (result) => result.words,
  instructions: (config) => copy.instructions(config.idleSeconds, config.gentle),
  Setup: ({ config, onChange }) => (
    <>
      <Choice
        label={copy.goal}
        value={config.goal.kind}
        options={[
          { value: "time", label: copy.goalKinds.time },
          { value: "words", label: copy.goalKinds.words },
        ]}
        onChange={(kind) =>
          onChange({ ...config, goal: kind === "time" ? { kind, minutes: 5 } : { kind, words: 300 } })
        }
      />
      <Choice
        label={copy.amount[config.goal.kind]}
        value={config.goal.kind === "time" ? config.goal.minutes : config.goal.words}
        options={(config.goal.kind === "time" ? MINUTES : WORDS).map((n) => ({
          value: n,
          label: n.toLocaleString("en"),
        }))}
        onChange={(n) =>
          onChange({
            ...config,
            goal: config.goal.kind === "time" ? { kind: "time", minutes: n } : { kind: "words", words: n },
          })
        }
      />
    </>
  ),
  Adjust: ({ config, onChange }) => (
    <>
      <Choice
        label={copy.idle}
        value={config.idleSeconds}
        options={IDLE.map((n) => ({ value: n, label: copy.seconds(n) }))}
        onChange={(idleSeconds) => onChange({ ...config, idleSeconds })}
      />
      <Choice
        label={copy.stopping}
        value={config.gentle}
        options={[
          { value: false, label: copy.erase },
          { value: true, label: copy.lock },
        ]}
        onChange={(gentle) => onChange({ ...config, gentle })}
      />
      <Choice
        label={copy.sight}
        value={config.blind}
        options={[
          { value: false, label: copy.open },
          { value: true, label: copy.blind },
        ]}
        onChange={(blind) => onChange({ ...config, blind })}
      />
      <Choice
        label={copy.prompt}
        value={config.prompt}
        options={[
          { value: false, label: copy.promptOff },
          { value: true, label: copy.promptOn },
        ]}
        onChange={(prompt) => onChange({ ...config, prompt })}
      />
    </>
  ),
  Run,
  Results,
};

export default activity;
