"use client";

import type { ActivityModule } from "@/activities/types";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { choiceReaction as copy, inputNames, trialStage } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { summarise, type TrialSummary } from "@/lib/trials";
import { TrialStage } from "@/shell/TrialStage";
import { TIMING, actionsFor, generateTrials, type ChoiceConfig } from "./engine";

const Stage: ActivityModule<ChoiceConfig, TrialSummary>["Stage"] = (props) => {
  const actions = actionsFor(props.config.options);
  const place = (action: string) => actions.indexOf(action) + 1;
  return (
    <TrialStage
      stage={props}
      trials={(seed) => generateTrials(seed, props.config)}
      timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 700 } : TIMING}
      buttons={actions.map((action) => ({ action, label: copy.zone(place(action)) }))}
      buttonStyle="min-h-[24dvh]"
      render={({ trial, phase }) => (
        <div role="img" aria-label={copy.stage} className="flex w-full gap-2 self-end sm:gap-3">
          {actions.map((action) => (
            <div key={action} className="flex flex-1 justify-center">
              <div
                data-lit={(phase === "open" && trial.answer === action) || undefined}
                className="aspect-square w-full max-w-28 bg-empty data-lit:bg-accent"
              />
            </div>
          ))}
        </div>
      )}
      verdict={(trial, record) =>
        record.response === null
          ? trialStage.noResponse
          : record.correct
            ? trialStage.correct
            : trialStage.wrong(copy.zoneLabel(place(trial.answer!)).toLowerCase())
      }
      toResult={(runner) => summarise(runner.records, runner.early)}
    />
  );
};

const Results: ActivityModule<ChoiceConfig, TrialSummary>["Results"] = ({ result, config, input, previous }) => {
  const comparable = measuresOf(
    previous.filter((s) => s.input === input && (s.config as ChoiceConfig).options === config.options),
  );
  const { medianMs, q1Ms, q3Ms } = result;
  return (
    <div className="space-y-12">
      {medianMs === null ? (
        <p className="text-lead">{copy.none}</p>
      ) : (
        <Figure value={`${Math.round(medianMs)}`} unit="ms" label={copy.medianOf} />
      )}
      <Facts
        items={[
          { label: copy.accuracy, value: copy.outOf(result.correct, result.total) },
          ...(q1Ms !== null && q3Ms !== null ? [{ label: copy.spread, value: copy.range(q1Ms, q3Ms) }] : []),
          { label: copy.early, value: `${result.early}` },
          ...(result.misses > 0 ? [{ label: copy.misses, value: `${result.misses}` }] : []),
          ...(comparable.length > 0 ? [{ label: copy.usual, value: copy.ms(median(comparable)) }] : []),
        ]}
      />
      {comparable.length > 0 && medianMs !== null && (
        <TrendChart
          values={[...comparable, medianMs]}
          middle={median(comparable)}
          title={copy.trendTitle(config.options, inputNames[input])}
          format={copy.ms}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<ChoiceConfig, TrialSummary> = {
  parseConfig: (stored) => ({
    options: (stored as Partial<ChoiceConfig> | undefined)?.options === 2 ? 2 : 4,
    trials: 24,
  }),
  practiceConfig: (config) => ({ ...config, trials: 8 }),
  measure: (result) => result.medianMs,
  timesReactions: true,
  Adjust: ({ config, onChange }) => (
    <Choice<2 | 4>
      label={copy.options}
      value={config.options}
      options={[
        { value: 2, label: "2" },
        { value: 4, label: "4" },
      ]}
      onChange={(options) => onChange({ ...config, options })}
    />
  ),
  Stage,
  Results,
};
export default activity;
