"use client";

import { useSyncExternalStore } from "react";
import { SETTINGS_KEY } from "./settings-script";

export const SETTINGS_VERSION = 1;

export type Theme = "system" | "light" | "dark";
export type Motion = "system" | "reduce";
export type Sound = "on" | "off";
export type Palette = "standard" | "safe";

export interface Settings {
  version: typeof SETTINGS_VERSION;
  theme: Theme;
  motion: Motion;
  /** Bells and breathing sounds. */
  sound: Sound;
  /** Colours for tasks that are about colour. */
  palette: Palette;
  /** "<activity>.<action>" to KeyboardEvent.code. Only changes from the default. */
  bindings: Record<string, string>;
  /** Last "Adjust" choice per activity. Each activity validates its own. */
  configs: Record<string, unknown>;
}

export const defaultSettings: Settings = {
  version: SETTINGS_VERSION,
  theme: "system",
  motion: "system",
  sound: "on",
  palette: "standard",
  bindings: {},
  configs: {},
};

/**
 * migrations[n] turns version n into version n + 1. Add an entry and raise
 * SETTINGS_VERSION; never edit one that has shipped.
 */
const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Never throws: anything unreadable becomes the default. */
export function parseSettings(raw: string | null): Settings {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? "null");
  } catch {
    return defaultSettings;
  }
  if (!isObject(data)) return defaultSettings;
  let version = typeof data.version === "number" ? data.version : 1;
  while (version < SETTINGS_VERSION && migrations[version]) {
    data = migrations[version]!(data as Record<string, unknown>);
    version += 1;
  }
  const d = data as Record<string, unknown>;
  return {
    version: SETTINGS_VERSION,
    theme: d.theme === "light" || d.theme === "dark" ? d.theme : "system",
    motion: d.motion === "reduce" ? "reduce" : "system",
    sound: d.sound === "off" ? "off" : "on",
    palette: d.palette === "safe" ? "safe" : "standard",
    bindings: isObject(d.bindings)
      ? Object.fromEntries(
          Object.entries(d.bindings).filter((e): e is [string, string] => typeof e[1] === "string"),
        )
      : {},
    configs: isObject(d.configs) ? d.configs : {},
  };
}

function applyToDocument(settings: Settings) {
  const { dataset } = document.documentElement;
  if (settings.theme === "system") delete dataset.theme;
  else dataset.theme = settings.theme;
  if (settings.motion === "system") delete dataset.motion;
  else dataset.motion = settings.motion;
}

let current: Settings | null = null;
const listeners = new Set<() => void>();

function read(): Settings {
  if (current === null) {
    try {
      current = parseSettings(localStorage.getItem(SETTINGS_KEY));
    } catch {
      current = defaultSettings;
    }
  }
  return current;
}

function publish(next: Settings) {
  current = next;
  applyToDocument(next);
  listeners.forEach((listener) => listener());
}

/** For code outside React. */
export const getSettings = read;

export function updateSettings(change: Partial<Omit<Settings, "version">>) {
  const next = { ...read(), ...change };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked. The choice still holds until the page is closed.
  }
  publish(next);
}

/** Replaces every setting, for an import. */
export const replaceSettings = (settings: Settings) => updateSettings(settings);

export function clearSettings() {
  try {
    localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // Nothing was stored in the first place.
  }
  publish(defaultSettings);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SETTINGS_KEY || event.key === null) publish(parseSettings(event.newValue));
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, read, () => defaultSettings);
}
