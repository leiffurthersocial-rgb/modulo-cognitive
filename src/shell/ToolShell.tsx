"use client";

import { useState, type ReactNode } from "react";
import type { AnyToolModule } from "@/activities/types";
import { Button, buttonStyles } from "@/components/Button";
import { shell as copy } from "@/copy/en";
import { unlockAudio } from "@/lib/audio";
import type { DailyItem } from "@/lib/daily";
import { addSession, replaceSession, type SessionRecord } from "@/lib/sessions";
import { updateSettings, useSettings } from "@/lib/settings";
import {
  AdjustPanel,
  IntroText,
  SavingNote,
  TrainsButton,
  pageStyles,
  useRunningAttribute,
  useScreenFocus,
  type Saving,
  type ShellMeta,
} from "./parts";
import { TodayBar, TodayNext, useToday } from "./Today";
import { useLoadedActivity } from "./useLoadedActivity";

type Screen =
  | { at: "intro" }
  | { at: "run"; config: unknown; startedAt: number }
  | { at: "results"; record: SessionRecord; saving: Saving };

/** Introduction, run and results, for tools that need no practice or timing. */
export function ToolShell({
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
  const { module: tool, failed, previous, remember } = useLoadedActivity<AnyToolModule>(meta.id);
  const config = tool?.parseConfig(settings.configs[meta.id]);
  const change = (next: unknown) =>
    updateSettings({ configs: { ...settings.configs, [meta.id]: next } });

  const today = useToday(meta.id, all);
  useRunningAttribute(screen.at === "run");
  const heading = useScreenFocus(screen.at);

  const begin = () => {
    if (tool?.sound) unlockAudio();
    setScreen({ at: "run", config, startedAt: Date.now() });
  };

  const settle = (record: SessionRecord, saved: Promise<void>) => {
    const done = (saving: Saving) =>
      setScreen((s) => (s.at === "results" && s.record === record ? { ...s, saving } : s));
    saved.then(
      () => done("saved"),
      () => done("failed"),
    );
  };

  const finish = (result: unknown) => {
    if (screen.at !== "run" || !tool) return;
    if (result === null) {
      setScreen({ at: "intro" });
      return;
    }
    const record: SessionRecord = {
      id: crypto.randomUUID(),
      version: 1,
      activity: meta.id,
      startedAt: screen.startedAt,
      durationMs: Date.now() - screen.startedAt,
      input: "mixed",
      config: screen.config,
      measure: tool.measure(result),
      result,
    };
    setScreen({ at: "results", record, saving: "saving" });
    settle(record, addSession(record));
  };

  const update = (old: SessionRecord, result: unknown) => {
    const record = { ...old, result };
    setScreen({ at: "results", record, saving: "saving" });
    settle(record, replaceSession(record));
  };

  if (screen.at === "run" && tool) {
    return (
      <main className="fixed inset-0 z-10 bg-surface">
        <tool.Run config={screen.config} onFinish={finish} />
      </main>
    );
  }

  return (
    <main id="content" className={pageStyles}>
      {screen.at === "intro" && (
        <>
          <TodayBar place={today} />
          <IntroText
            meta={meta}
            instructions={tool?.instructions?.(config) ?? meta.instructions}
            keys={{}}
            heading={heading}
          />
          {tool?.Setup && (
            <div className="mt-10 space-y-6">
              <tool.Setup config={config} onChange={change} />
            </div>
          )}
          <Button variant="primary" className="mt-10 min-w-40" disabled={!previous} onClick={begin}>
            {copy.start}
          </Button>
          <p className="mt-4 min-h-6 text-small text-soft" role="status">
            {failed ? copy.loadFailed : null}
          </p>
          <div className="mt-6 border-t border-line pt-4">
            <TrainsButton>{trains}</TrainsButton>
            {tool?.Adjust && (
              <AdjustPanel>
                <tool.Adjust config={config} onChange={change} />
              </AdjustPanel>
            )}
          </div>
        </>
      )}

      {screen.at === "results" && tool && (
        <>
          <h1 ref={heading} tabIndex={-1} className="text-title font-semibold">
            {meta.name}
          </h1>
          <div className="mt-8">
            <tool.Results
              result={screen.record.result}
              previous={previous ?? []}
              onUpdate={(result: unknown) => update(screen.record, result)}
            />
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3">
            <TodayNext place={today} />
            <Button
              variant={today ? "secondary" : "primary"}
              onClick={() => {
                remember(screen.record);
                setScreen({ at: "intro" });
              }}
            >
              {copy.newSession}
            </Button>
            <a href="/" className={buttonStyles.secondary}>
              {copy.allActivities}
            </a>
          </div>
          <SavingNote saving={screen.saving} />
          <div className="mt-8 border-t border-line pt-4">
            <TrainsButton>{trains}</TrainsButton>
          </div>
        </>
      )}
    </main>
  );
}
