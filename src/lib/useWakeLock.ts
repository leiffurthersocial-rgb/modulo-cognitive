"use client";

import { useEffect, useState } from "react";

/** Keeps the screen on while mounted. Returns false where that isn't possible. */
export function useWakeLock(): boolean {
  const [works, setWorks] = useState(true);
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let live = true;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        if (!("wakeLock" in navigator)) throw new Error("unsupported");
        const next = await navigator.wakeLock.request("screen");
        if (live) lock = next;
        else void next.release();
      } catch {
        if (live) setWorks(false);
      }
    };
    void request();
    // The browser drops the lock whenever the page is hidden.
    document.addEventListener("visibilitychange", request);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, []);
  return works;
}
