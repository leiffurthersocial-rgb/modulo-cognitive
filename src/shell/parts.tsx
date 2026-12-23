"use client";

import { useEffect, useRef, type ReactNode, type Ref } from "react";
import type { ActionDef, ActivityMeta } from "@/activities/types";
import { Button } from "@/components/Button";
import { GlyphMark } from "@/components/Glyph";
import { Key } from "@/components/Key";
import { shell as copy, trainsPanel } from "@/copy/en";
import { keyLabel } from "@/lib/keys";
import { useSettings } from "@/lib/settings";

/** Only what the shell needs, so the long texts stay out of the page's data. */
export type ShellMeta = Pick<
  ActivityMeta,
  "id" | "name" | "description" | "glyph" | "instructions" | "actions"
>;

export type Saving = "saving" | "saved" | "failed" | "off";

export const pageStyles = "mx-auto max-w-5xl px-5 pt-8 pb-24 *:max-w-3xl sm:px-8 sm:pt-16";

export function IntroText({
  meta,
  instructions,
  keys,
  heading,
}: {
  meta: ShellMeta;
  instructions: readonly string[];
  keys: Record<string, string>;
  heading: Ref<HTMLHeadingElement>;
}) {
  return (
    <>
      <GlyphMark glyph={meta.glyph} className="size-16 sm:size-20" />
      <h1 ref={heading} tabIndex={-1} className="mt-8 text-display font-semibold">
        {meta.name}
      </h1>
      <p className="mt-3 text-lead text-soft">{meta.description}</p>
      <ul className="mt-8 space-y-2 *:max-w-[60ch]">
        {instructions.map((line) => (
          <li key={line}>{withKeys(line, keys)}</li>
        ))}
      </ul>
    </>
  );
}

export function AdjustPanel({ children }: { children: ReactNode }) {
  return (
    <details className="mt-2">
      <summary className="flex min-h-11 w-fit items-center font-medium prose-link">{copy.adjust}</summary>
      <div className="space-y-6 py-4">{children}</div>
    </details>
  );
}

/** The "What this trains" button and the dialog it opens. */
export function TrainsButton({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button variant="quiet" onClick={() => panel.current?.showModal()}>
        {trainsPanel.open}
      </Button>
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
        {children}
      </dialog>
    </>
  );
}

/** Under Start. Says so before a run, not only after it, if nothing will be saved. */
export function StartNote({ failed, note }: { failed: boolean; note: string | null }) {
  const { tracking } = useSettings();
  return (
    <p className="mt-4 min-h-6 text-small text-soft" role="status">
      {failed ? copy.loadFailed : [note, tracking === "off" ? copy.willNotSave : null].filter(Boolean).join(" ")}
    </p>
  );
}

export function SavingNote({ saving }: { saving: Saving }) {
  return (
    <p className="mt-4 min-h-6 text-small text-soft" role="status">
      {{ saving: copy.saving, saved: copy.saved, failed: copy.notSaved, off: copy.untracked }[saving]}
    </p>
  );
}

/** Hides the header while `running` is true. */
export function useRunningAttribute(running: boolean) {
  useEffect(() => {
    if (!running) return;
    document.documentElement.dataset.running = "";
    return () => {
      delete document.documentElement.dataset.running;
    };
  }, [running]);
}

/** Moves focus to the new screen's heading, so screen readers and keys follow. */
export function useScreenFocus(screen: string) {
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [screen]);
  return heading;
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
