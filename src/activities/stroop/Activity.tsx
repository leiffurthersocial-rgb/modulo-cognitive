"use client";

import type { ActivityModule } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { settingsCopy, stroop as copy, trialStage } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { updateSettings, useSettings, type Palette } from "@/lib/settings";
import { costOf, type CostResult } from "@/lib/trials";
import { CostResults } from "@/shell/CostResults";
import { TrialStage } from "@/shell/TrialStage";
import { SLOTS, TIMING, generateTrials, type StroopConfig } from "./engine";

type ColourName = keyof typeof copy.colours;

/**
 * Inks for a dark plate that is the same in both themes, so the task doesn't
 * change with the theme. "safe" also steps in brightness.
 */
const PALETTES: Record<Palette, { name: ColourName; ink: string }[]> = {
  standard: [
    { name: "red", ink: "#ff5148" },
    { name: "green", ink: "#2fc55f" },
    { name: "blue", ink: "#5a96ff" },
    { name: "yellow", ink: "#ffdc3a" },
  ],
  safe: [
    { name: "blue", ink: "#3d7dff" },
    { name: "orange", ink: "#e8762b" },
    { name: "yellow", ink: "#ffe14a" },
    { name: "white", ink: "#ffffff" },
  ],
};

const Stage: ActivityModule<StroopConfig, CostResult>["Stage"] = (props) => {
  const colours = PALETTES[useSettings().palette];
  return (
    <TrialStage
      stage={props}
      trials={(seed) => generateTrials(seed, props.config)}
      timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 900 } : TIMING}
      buttons={SLOTS.map((action, i) => ({ action, label: copy.colours[colours[i]!.name] }))}
      render={({ trial, phase }) => (
        <div className="grid h-[min(34dvh,15rem)] w-full max-w-xl place-items-center bg-[#16181a]">
          {phase === "open" && (
            <p
              data-testid="word"
              className="text-[clamp(3.25rem,14vw,6rem)] leading-none font-bold"
              style={{ color: colours[trial.ink]!.ink }}
            >
              {copy.colours[colours[trial.word]!.name]}
            </p>
          )}
        </div>
      )}
      verdict={(trial, record) =>
        record.response === null
          ? trialStage.noResponse
          : record.correct
            ? trialStage.correct
            : trialStage.wrong(copy.colours[colours[trial.ink]!.name].toLowerCase())
      }
      toResult={(runner) => costOf(runner, "congruent", "incongruent")}
    />
  );
};

const activity: ActivityModule<StroopConfig, CostResult> = {
  parseConfig: () => ({ trials: 48 }),
  practiceConfig: () => ({ trials: 8 }),
  measure: (result) => result.costMs,
  timesReactions: true,
  Adjust: function Adjust() {
    const { palette } = useSettings();
    return (
      <Choice
        label={settingsCopy.palette}
        value={palette}
        options={(["standard", "safe"] as const).map((value) => ({ value, label: settingsCopy.palettes[value] }))}
        onChange={(next) => updateSettings({ palette: next })}
      />
    );
  },
  Stage,
  Results: ({ result, previous }) => (
    <CostResults result={result} previous={measuresOf(previous)} label={copy.cost} easy={copy.easy} hard={copy.hard} />
  ),
};
export default activity;
