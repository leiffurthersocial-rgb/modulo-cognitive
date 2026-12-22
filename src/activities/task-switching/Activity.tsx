"use client";

import type { ActivityModule } from "@/activities/types";
import { taskSwitching as copy, trialStage } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { costOf, type CostResult } from "@/lib/trials";
import { CostResults } from "@/shell/CostResults";
import { TrialStage } from "@/shell/TrialStage";
import { TIMING, generateTrials, type Side, type SwitchConfig } from "./engine";

const both = (side: Side) => (
  <span>
    {copy.answers.parity[side]}
    <br />
    {copy.answers.size[side]}
  </span>
);

const Stage: ActivityModule<SwitchConfig, CostResult>["Stage"] = (props) => (
  <TrialStage
    stage={props}
    trials={(seed) => generateTrials(seed, props.config)}
    timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 900 } : TIMING}
    buttons={[
      { action: "left", label: both("left") },
      { action: "right", label: both("right") },
    ]}
    buttonStyle="min-h-[22dvh]"
    render={({ trial, phase }) => (
      <div className="flex h-56 flex-col items-center gap-6 text-center">
        {phase === "open" ? (
          <>
            <p className="text-title font-semibold">{copy.questions[trial.rule]}</p>
            <p className="text-figure font-medium">{trial.digit}</p>
          </>
        ) : (
          <span className="m-auto size-1.5 bg-edge" />
        )}
      </div>
    )}
    verdict={(trial, record) =>
      record.response === null
        ? trialStage.noResponse
        : record.correct
          ? trialStage.correct
          : trialStage.wrong(copy.answers[trial.rule][trial.answer].toLowerCase())
    }
    toResult={(runner) => costOf(runner, "repeat", "switch")}
  />
);

const activity: ActivityModule<SwitchConfig, CostResult> = {
  parseConfig: () => ({ trials: 48 }),
  practiceConfig: () => ({ trials: 8 }),
  measure: (result) => result.costMs,
  timesReactions: true,
  Stage,
  Results: ({ result, previous }) => (
    <CostResults result={result} previous={measuresOf(previous)} label={copy.cost} easy={copy.easy} hard={copy.hard} />
  ),
};
export default activity;
