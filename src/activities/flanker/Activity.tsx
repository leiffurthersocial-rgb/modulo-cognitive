"use client";

import type { ActivityModule } from "@/activities/types";
import { flanker as copy, trialStage } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { costOf, type CostResult } from "@/lib/trials";
import { CostResults } from "@/shell/CostResults";
import { TrialStage } from "@/shell/TrialStage";
import { TIMING, generateTrials, type Direction, type FlankerConfig } from "./engine";

/** Both directions fill the same box, so position gives nothing away. */
const arrow = (direction: Direction, x: number) => (
  <path key={x} d={direction === "left" ? `M${x + 17} 2l-10 10 10 10` : `M${x + 7} 2l10 10-10 10`} />
);

const Stage: ActivityModule<FlankerConfig, CostResult>["Stage"] = (props) => (
  <TrialStage
    stage={props}
    trials={(seed) => generateTrials(seed, props.config)}
    timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 700 } : TIMING}
    buttons={[
      { action: "left", label: copy.actions.left },
      { action: "right", label: copy.actions.right },
    ]}
    buttonStyle="min-h-[24dvh]"
    render={({ trial, phase }) => (
      <svg viewBox="0 0 120 24" className="w-full max-w-xl" role="img" aria-label={copy.stage}>
        {phase === "open" ? (
          <g className="fill-none stroke-ink" strokeWidth="4.5">
            {[0, 1, 2, 3, 4].map((i) => arrow(i === 2 ? trial.answer : trial.neighbours, 2 + i * 24))}
          </g>
        ) : (
          <rect x="59" y="11" width="2" height="2" className="fill-edge" />
        )}
      </svg>
    )}
    verdict={(trial, record) =>
      record.response === null
        ? trialStage.noResponse
        : record.correct
          ? trialStage.correct
          : trialStage.wrong(copy.answers[trial.answer])
    }
    toResult={(runner) => costOf(runner, "congruent", "incongruent")}
  />
);

const activity: ActivityModule<FlankerConfig, CostResult> = {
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
