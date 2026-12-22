"use client";

import type { ActivityModule } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { goNoGo as copy } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { TrialStage } from "@/shell/TrialStage";
import { TIMING, generateTrials, score, type GoNoGoConfig, type GoNoGoResult } from "./engine";

const share = (result: GoNoGoResult) => (result.commissions / result.noGoTotal) * 100;

const Stage: ActivityModule<GoNoGoConfig, GoNoGoResult>["Stage"] = (props) => (
  <TrialStage
    stage={props}
    trials={(seed) => generateTrials(seed, props.config)}
    timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 700 } : TIMING}
    buttons={[{ action: "go", label: copy.actions.go }]}
    buttonStyle="min-h-[24dvh]"
    render={({ trial, phase }) => (
      <svg viewBox="0 0 100 100" className="size-[min(44vw,30dvh)]" role="img" aria-label={trial.answer ? copy.go : copy.noGo}>
        {phase !== "open" ? (
          <rect x="48" y="48" width="4" height="4" className="fill-edge" />
        ) : trial.answer ? (
          <rect width="100" height="100" className="fill-accent" />
        ) : (
          <g className="fill-none stroke-ink" strokeWidth="4">
            <rect x="2" y="2" width="96" height="96" />
            <path d="M2 2 98 98M98 2 2 98" />
          </g>
        )}
      </svg>
    )}
    verdict={(trial, record) =>
      copy.verdicts[trial.answer ? (record.correct ? "hit" : "miss") : record.correct ? "held" : "slip"]
    }
    toResult={score}
  />
);

const Results: ActivityModule<GoNoGoConfig, GoNoGoResult>["Results"] = ({ result, previous }) => {
  const earlier = measuresOf(previous);
  return (
    <div className="space-y-12">
      <Figure value={`${result.commissions}`} unit={copy.of(result.noGoTotal)} label={copy.slips} />
      <Facts
        items={[
          { label: copy.omissions, value: copy.outOf(result.omissions, result.goTotal) },
          ...(result.medianMs !== null ? [{ label: copy.median, value: copy.ms(result.medianMs) }] : []),
          { label: copy.early, value: `${result.early}` },
        ]}
      />
      {earlier.length > 0 && (
        <TrendChart
          values={[...earlier, share(result)]}
          middle={median(earlier)}
          title={copy.trendTitle}
          format={copy.percent}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<GoNoGoConfig, GoNoGoResult> = {
  parseConfig: (stored) => ({ trials: (stored as Partial<GoNoGoConfig> | undefined)?.trials === 100 ? 100 : 50 }),
  practiceConfig: () => ({ trials: 10 }),
  measure: share,
  timesReactions: true,
  Adjust: ({ config, onChange }) => (
    <Choice
      label={copy.length}
      value={config.trials}
      options={[50, 100].map((n) => ({ value: n, label: `${n}` }))}
      onChange={(trials) => onChange({ trials })}
    />
  ),
  Stage,
  Results,
};
export default activity;
