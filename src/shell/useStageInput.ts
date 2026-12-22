"use client";

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import type { InputSource } from "@/lib/sessions";
import { eventTime } from "@/lib/timing";
import { swallowClick } from "./swallowClick";

/**
 * Turns keydown and pointerdown into timed actions while a stage is running.
 * Spread `pointerProps(action)` on whatever should respond to touch.
 */
export function useStageInput(
  running: boolean,
  keys: Record<string, string | readonly string[]>,
  onAction: (action: string, time: number) => void,
) {
  const latest = useRef(onAction);
  useEffect(() => {
    latest.current = onAction;
  });
  const used = useRef(new Set<InputSource>());

  useEffect(() => {
    if (!running) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const action = Object.keys(keys).find((id) => [keys[id]].flat().includes(event.code));
      if (!action) return;
      event.preventDefault();
      if (event.repeat) return;
      used.current.add("keyboard");
      latest.current(action, eventTime(event));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [running, keys]);

  const pointerProps = useCallback(
    (action: string) => ({
      onPointerDown: (event: ReactPointerEvent) => {
        if (!running || event.button !== 0 || !event.isPrimary) return;
        swallowClick();
        const type = event.pointerType;
        used.current.add(type === "touch" || type === "pen" ? type : "mouse");
        latest.current(action, eventTime(event.nativeEvent));
      },
    }),
    [running],
  );

  const inputUsed = useCallback((): InputSource => {
    const [first, ...others] = used.current;
    return others.length > 0 ? "mixed" : (first ?? "keyboard");
  }, []);

  return { pointerProps, inputUsed };
}
