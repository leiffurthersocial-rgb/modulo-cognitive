"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ActivityMeta } from "@/activities/types";
import { settingsCopy as copy } from "@/copy/en";
import { isBindable, keyLabel } from "@/lib/keys";
import { readBackup, writeBackup } from "@/lib/backup";
import { download } from "@/lib/download";
import { allSessions, clearSessions, importSessions } from "@/lib/sessions";
import { clearSettings, getSettings, replaceSettings, updateSettings, useSettings, type Motion, type Palette, type Sound, type Theme, type Tracking } from "@/lib/settings";
import { Button } from "./Button";
import { Checks } from "./Checks";
import { Choice } from "./Choice";

const options = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

type Item = Pick<ActivityMeta, "id" | "name" | "actions">;

export function SettingsForm({ activities }: { activities: Item[] }) {
  const settings = useSettings();
  return (
    <div className="mt-8 divide-y divide-line sm:mt-12">
      <Row>
        <Choice
          label={copy.theme}
          value={settings.theme}
          options={options<Theme>(copy.themes)}
          onChange={(theme) => updateSettings({ theme })}
        />
      </Row>
      <Row>
        <Choice
          label={copy.motion}
          value={settings.motion}
          options={options<Motion>(copy.motions)}
          onChange={(motion) => updateSettings({ motion })}
        />
      </Row>
      <Row>
        <Choice
          label={copy.sound}
          value={settings.sound}
          options={options<Sound>(copy.sounds)}
          onChange={(sound) => updateSettings({ sound })}
        >
          <p className="mt-2 text-small text-soft">{copy.soundBody}</p>
        </Choice>
      </Row>
      <Row>
        <Choice
          label={copy.palette}
          value={settings.palette}
          options={options<Palette>(copy.palettes)}
          onChange={(palette) => updateSettings({ palette })}
        >
          <p className="mt-2 max-w-[60ch] text-small text-soft">{copy.paletteBody}</p>
        </Choice>
      </Row>
      <Row>
        <Choice<Tracking>
          label={copy.untracked}
          value={settings.tracking}
          options={[
            { value: "on", label: copy.untrackedOff },
            { value: "off", label: copy.untrackedOn },
          ]}
          onChange={(tracking) => updateSettings({ tracking })}
        >
          <p className="mt-3 max-w-[60ch] text-soft">{copy.untrackedBody}</p>
        </Choice>
      </Row>
      <Row>
        <Checks
          label={copy.daily}
          className="mt-3 grid gap-x-8 sm:grid-cols-2"
          options={activities.map((a) => ({ value: a.id, label: a.name }))}
          on={activities.map((a) => a.id).filter((id) => !settings.dailyOff.includes(id))}
          onChange={(on) => updateSettings({ dailyOff: activities.map((a) => a.id).filter((id) => !on.includes(id)) })}
        >
          <p className="max-w-[60ch] text-soft">{copy.dailyBody}</p>
        </Checks>
      </Row>
      <Row>
        <Keys activities={activities.filter((a) => a.actions.length > 0)} />
      </Row>
      <Row>
        <Data />
      </Row>
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <section className="py-8 first:pt-0">{children}</section>;
}

function Keys({ activities }: { activities: Item[] }) {
  const { bindings } = useSettings();
  const [listening, setListening] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  useEffect(() => {
    if (listening === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        setListening(null);
        return;
      }
      event.preventDefault();
      if (event.repeat) return;
      if (event.key === "Escape") {
        setListening(null);
      } else if (isBindable(event.code)) {
        updateSettings({ bindings: { ...bindings, [listening]: event.code } });
        setListening(null);
      } else {
        setRejected(true);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [listening, bindings]);

  return (
    <>
      <h2 className="font-semibold">{copy.keys}</h2>
      <p className="mt-1 text-soft">{copy.keysBody}</p>
      <ul className="mt-4 space-y-3">
        {activities.flatMap((activity) =>
          activity.actions.map((action) => {
            const id = `${activity.id}.${action.id}`;
            const key = keyLabel(bindings[id] ?? action.key);
            return (
              <li key={id} className="flex items-center justify-between gap-x-6">
                <span>
                  {activity.name} <span className="text-soft">{action.label}</span>
                </span>
                <Button
                  className="min-w-28 shrink-0 sm:min-w-32"
                  aria-label={
                    listening === id ? copy.pressKey : copy.changeKey(activity.name, action.label, key)
                  }
                  onClick={() => {
                    setRejected(false);
                    setListening(id);
                  }}
                  // The key that is released ends the choice; it must not press the button again.
                  onKeyUp={(event) => event.preventDefault()}
                  onBlur={() => setListening(null)}
                >
                  {listening === id ? copy.pressKey : key}
                </Button>
              </li>
            );
          }),
        )}
      </ul>
      <p role="status" className="mt-2 min-h-6 text-small text-soft">
        {listening !== null && rejected ? copy.keyRejected : null}
      </p>
      {Object.keys(bindings).length > 0 && (
        <Button variant="quiet" onClick={() => updateSettings({ bindings: {} })}>
          {copy.resetKeys}
        </Button>
      )}
    </>
  );
}

function Data() {
  const [step, setStep] = useState<"idle" | "confirm" | "deleted" | "failed">("idle");
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (step === "confirm") keep.current?.focus();
  }, [step]);

  const deleteAll = async () => {
    try {
      await clearSessions();
      clearSettings();
      setStep("deleted");
    } catch {
      setStep("failed");
    }
  };

  const { tracking } = useSettings();
  const [note, setNote] = useState("");
  const chooser = useRef<HTMLInputElement>(null);

  const exportAll = async () => {
    try {
      const now = new Date();
      const text = writeBackup({ settings: getSettings(), sessions: await allSessions() }, now);
      const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => `${n}`.padStart(2, "0")).join("-");
      download(`modulo-cognitive-${day}.json`, text, "application/json");
      setNote("");
    } catch {
      setNote(copy.exportFailed);
    }
  };

  const importFile = async (file: File) => {
    const backup = readBackup(await file.text().catch(() => ""));
    if (!backup) {
      setNote(copy.importRefused);
      return;
    }
    try {
      const added = await importSessions(backup.sessions);
      replaceSettings(backup.settings);
      setNote(copy.imported(added));
    } catch {
      setNote(copy.importFailed);
    }
  };

  return (
    <>
      <h2 className="font-semibold">{copy.data}</h2>
      <p className="mt-1 max-w-[60ch] text-soft">{copy.dataBody}</p>
      <div className="mt-4 flex flex-wrap gap-4">
        <Button onClick={exportAll}>{copy.export}</Button>
        <Button onClick={() => chooser.current?.click()}>{copy.import}</Button>
        <input
          ref={chooser}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label={copy.import}
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Lets the same file be chosen again.
            event.target.value = "";
            if (file) void importFile(file);
          }}
        />
      </div>
      <p className="mt-3 max-w-[60ch] text-small text-soft">{copy.importBody}</p>
      <p role="status" className="mt-2 mb-2 min-h-6">
        {note}
      </p>
      {step === "confirm" ? (
        <div className="mt-4">
          <p className="font-semibold">{copy.deleteConfirm}</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <button
              ref={keep}
              type="button"
              className="min-h-12 bg-ink px-6 font-semibold text-surface"
              onClick={() => setStep("idle")}
            >
              {copy.deleteNo}
            </button>
            <Button onClick={deleteAll}>{copy.deleteYes}</Button>
          </div>
        </div>
      ) : (
        <Button className="mt-4" onClick={() => setStep("confirm")}>
          {copy.delete}
        </Button>
      )}
      <p role="status" className="mt-3 min-h-6">
        {step === "deleted" ? (tracking === "off" ? copy.deletedUntracked : copy.deleted) : step === "failed" ? copy.deleteFailed : null}
      </p>
    </>
  );
}
