"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { listSessions, type SessionRecord } from "@/lib/sessions";

const modules = new Map<string, Promise<unknown>>();

/** One chunk per activity; only this activity's is ever requested. */
function load(id: string) {
  let code = modules.get(id);
  if (!code) {
    code = import(`../activities/${id}/Activity.tsx`).then(
      (file: { default: unknown }) => file.default,
      () => null,
    );
    modules.set(id, code);
  }
  return code;
}

/**
 * Loads one activity's own code and its earlier sessions. Rendering waits for
 * the code, at build time too, so the page's HTML already holds the whole
 * introduction and nothing moves when the page comes alive. The earlier
 * sessions follow; until then `previous` is null.
 */
export function useLoadedActivity<Module>(
  id: string,
  onReady?: (module: Module, previous: SessionRecord[]) => void,
) {
  const loaded = use(load(id)) as Module | null;
  const [previous, setPrevious] = useState<SessionRecord[] | null>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });

  useEffect(() => {
    let live = true;
    listSessions(id)
      .catch(() => [])
      .then((list: SessionRecord[]) => {
        if (!live || !loaded) return;
        setPrevious(list);
        ready.current?.(loaded, list);
      });
    return () => {
      live = false;
    };
  }, [id, loaded]);

  const remember = useCallback((record: SessionRecord) => {
    setPrevious((list) => [...(list ?? []), record]);
  }, []);

  return { module: loaded, failed: loaded === null, previous, remember };
}

/** True once if the address ends in #start, which it then removes. */
export function takeStartRequest(): boolean {
  if (window.location.hash !== "#start") return false;
  window.history.replaceState(window.history.state, "", window.location.pathname);
  return true;
}
