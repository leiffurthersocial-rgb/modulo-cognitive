"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listSessions, type SessionRecord } from "@/lib/sessions";

/** Loads one activity's own code and its earlier sessions. */
export function useLoadedActivity<Module>(
  id: string,
  onReady?: (module: Module, previous: SessionRecord[]) => void,
) {
  const [loaded, setLoaded] = useState<Module | "failed" | null>(null);
  const [previous, setPrevious] = useState<SessionRecord[] | null>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });

  useEffect(() => {
    let live = true;
    // One chunk per activity; only this activity's is ever requested.
    const code: Promise<{ default: Module }> = import(`../activities/${id}/Activity.tsx`);
    const history: Promise<SessionRecord[]> = listSessions(id).catch(() => []);
    Promise.all([code, history]).then(
      ([file, list]) => {
        if (!live) return;
        setLoaded(file.default);
        setPrevious(list);
        ready.current?.(file.default, list);
      },
      () => live && setLoaded("failed"),
    );
    return () => {
      live = false;
    };
  }, [id]);

  const remember = useCallback((record: SessionRecord) => {
    setPrevious((list) => [...(list ?? []), record]);
  }, []);

  return {
    module: loaded === "failed" ? null : loaded,
    failed: loaded === "failed",
    previous,
    remember,
  };
}

/** True once if the address ends in #start, which it then removes. */
export function takeStartRequest(): boolean {
  if (window.location.hash !== "#start") return false;
  window.history.replaceState(window.history.state, "", window.location.pathname);
  return true;
}
