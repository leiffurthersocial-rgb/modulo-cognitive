import type { ComponentType } from "react";
import type { Glyph } from "@/components/Glyph";
import type { InputSource, SessionRecord } from "@/lib/sessions";
import type { SourceId } from "@/copy/sources";

export type Category = "memory" | "speed" | "attention" | "reasoning" | "search" | "writing" | "calm";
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
  /** Shown before starting. "{respond}" becomes that action's current key. */
  instructions: readonly string[];
  actions: readonly ActionDef[];
  measure: { label: string; unit: string; better: "lower" | "higher" };
  evidence: Evidence;
  trains: { skill: string; dailyLife: string; evidence: string; howToUse: string };
  sources: readonly SourceId[];
}

export interface StageProps<Config, Result> {
  config: Config;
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
  measure: (result: Result) => number;
  Adjust?: ComponentType<{ config: Config; onChange: (config: Config) => void }>;
  Stage: ComponentType<StageProps<Config, Result>>;
  Results: ComponentType<{ result: Result; input: InputSource; previous: SessionRecord[] }>;
}

// The shell treats every activity alike and never looks inside these two.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyActivityModule = ActivityModule<any, any>;
