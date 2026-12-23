import type { ComponentType } from "react";
import type { Glyph } from "@/components/Glyph";
import type { InputSource, SessionRecord } from "@/lib/sessions";
import type { SourceId } from "@/copy/sources";

export type Category = "memory" | "learning" | "speed" | "attention" | "reasoning" | "search" | "writing" | "calm";
export type Evidence = "practice" | "transfer" | "wellbeing";

export interface ActionDef {
  id: string;
  label: string;
  /** Default KeyboardEvent.code. */
  key: string;
}

export interface ActivityMeta {
  id: string;
  name: string;
  description: string;
  category: Category;
  /** Typical length, used by the home page and the daily session. */
  minutes: number;
  glyph: Glyph;
  /** "timed" has practice, countdown and pause. "tool" goes straight in. */
  shell: "timed" | "tool";
  /** Shown before starting. "{respond}" becomes that action's current key. */
  instructions: readonly string[];
  actions: readonly ActionDef[];
  measure: { label: string; unit: string; better: "lower" | "higher"; whole?: boolean };
  /**
   * Options that change what a result means. Runs that differ in one are never
   * charted together. "input" stands for keyboard, touch and so on.
   */
  compareBy?: readonly string[];
  evidence: Evidence;
  trains: { skill: string; dailyLife: string; evidence: string; howToUse: string };
  sources: readonly SourceId[];
}

export interface StageProps<Config, Result> {
  config: Config;
  mode: "practice" | "run";
  seed: number;
  /** False during the countdown and while paused. Timing must not advance. */
  running: boolean;
  /** Action id to KeyboardEvent.code, with the user's changes applied. */
  keys: Record<string, string>;
  onPause: () => void;
  onFinish: (result: Result, input: InputSource) => void;
}

/** What an activity's Activity.tsx exports by default. */
export interface ActivityModule<Config, Result> {
  /** Turns stored or missing options into valid ones. */
  parseConfig: (stored: unknown) => Config;
  practiceConfig: (config: Config) => Config;
  /** Fills in what depends on earlier runs, such as an adaptive level. Oldest run first. */
  prepare?: (config: Config, previous: SessionRecord[]) => Config;
  /** Replaces meta.instructions once the options are known. */
  instructions?: (config: Config) => readonly string[];
  /** Shown above the countdown, for example "2-back". */
  label?: (config: Config) => string;
  /** Replaces the usual note on the pause screen. */
  pausedNote?: string;
  /** True if results are reaction times, so the shell explains input lag. */
  timesReactions?: boolean;
  /** True if the run can't work without sound, which browsers allow only after a click. */
  needsSound?: (config: Config) => boolean;
  /** Null if the run gave too little to measure. */
  measure: (result: Result) => number | null;
  Adjust?: ComponentType<{ config: Config; onChange: (config: Config) => void }>;
  Stage: ComponentType<StageProps<Config, Result>>;
  Results: ComponentType<{
    result: Result;
    config: Config;
    input: InputSource;
    previous: SessionRecord[];
  }>;
}

/** For activities without practice or timing: the writing and calm tools. */
export interface ToolModule<Config, Result> {
  parseConfig: (stored: unknown) => Config;
  /** Null if the run gave too little to measure. */
  measure: (result: Result) => number | null;
  instructions?: (config: Config) => readonly string[];
  /** True if the tool may play sound, which browsers allow only after a click. */
  sound?: boolean;
  /** The one choice worth seeing at once. */
  Setup?: ComponentType<{ config: Config; onChange: (config: Config) => void }>;
  Adjust?: ComponentType<{ config: Config; onChange: (config: Config) => void }>;
  /** Fills the screen until `onFinish`. Null means there is nothing to report. */
  Run: ComponentType<{ config: Config; onFinish: (result: Result | null) => void }>;
  /** `onUpdate` replaces the saved result, for a note added afterwards. */
  Results: ComponentType<{
    result: Result;
    previous: SessionRecord[];
    onUpdate: (result: Result) => void;
  }>;
}

// The shell treats every activity alike and never looks inside these two.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyActivityModule = ActivityModule<any, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyToolModule = ToolModule<any, any>;
