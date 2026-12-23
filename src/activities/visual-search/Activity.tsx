"use client";

import type { ActivityModule } from "@/activities/types";
import { Facts, Figure } from "@/components/Figure";
import { PointChart } from "@/components/PointChart";
import { TrendChart } from "@/components/TrendChart";
import { inputNames, trialStage, visualSearch as copy } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { TrialStage } from "@/shell/TrialStage";
import { GRID, TIMING, generateTrials, score, type Item, type SearchConfig, type SearchResult } from "./engine";

function Shape({ kind, x, y }: Item) {
  if (kind === "filled-square") return <rect x={x - 0.27} y={y - 0.27} width="0.54" height="0.54" className="fill-ink" />;
  return kind === "filled-circle" ? (
    <circle cx={x} cy={y} r="0.3" className="fill-ink" />
  ) : (
    <circle cx={x} cy={y} r="0.265" strokeWidth="0.07" className="fill-none stroke-ink" />
  );
}

const Stage: ActivityModule<SearchConfig, SearchResult>["Stage"] = (props) => (
  <TrialStage
    stage={props}
    trials={(seed) => generateTrials(seed, props.config)}
    timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 1200 } : TIMING}
    buttons={[
      { action: "there", label: copy.actions.there },
      { action: "absent", label: copy.actions.absent },
    ]}
    buttonStyle="min-h-24"
    render={({ trial, phase }) => (
      <svg
        viewBox={`0 0 ${GRID} ${GRID}`}
        role="img"
        aria-label={copy.stage}
        className="aspect-square w-full max-w-[56dvh]"
      >
        {phase === "gap" ? (
          <rect x={GRID / 2 - 0.05} y={GRID / 2 - 0.05} width="0.1" height="0.1" className="fill-edge" />
        ) : (
          trial.items.map((item) => <Shape key={`${item.x} ${item.y}`} {...item} />)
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
    toResult={score}
  />
);

const Results: ActivityModule<SearchConfig, SearchResult>["Results"] = ({ result, input, previous }) => {
  const comparable = measuresOf(previous.filter((s) => s.input === input));
  return (
    <div className="space-y-12">
      {result.medianMs === null ? (
        <p className="text-lead">{copy.none}</p>
      ) : (
        <Figure value={copy.value(result.medianMs)} unit="s" label={copy.medianOf} />
      )}
      <Facts
        items={[
          { label: copy.accuracy, value: copy.outOf(result.correct, result.total) },
          // A line can slope down by chance, and "extra time" would then be nonsense.
          ...(result.perItemMs !== null && result.perItemMs > 0
            ? [{ label: copy.perItem, value: copy.ms(result.perItemMs) }]
            : []),
          { label: copy.early, value: `${result.early}` },
          ...(result.misses > 0 ? [{ label: copy.misses, value: `${result.misses}` }] : []),
          ...(comparable.length > 0 ? [{ label: copy.usual, value: copy.seconds(median(comparable)) }] : []),
        ]}
      />
      <PointChart
        points={result.bySize.map((p) => ({ x: p.size, y: p.medianMs, label: `${p.size}` }))}
        title={copy.chartTitle}
        summary={result.bySize
          .map((p) => copy.chartItem(p.size, p.medianMs === null ? null : copy.seconds(p.medianMs)))
          .join(", ")}
        format={copy.seconds}
      />
      {comparable.length > 0 && result.medianMs !== null && (
        <TrendChart
          values={[...comparable, result.medianMs]}
          middle={median(comparable)}
          title={copy.trendTitle(inputNames[input])}
          format={copy.seconds}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<SearchConfig, SearchResult> = {
  parseConfig: () => ({ trials: 48 }),
  practiceConfig: () => ({ trials: 6 }),
  measure: (result) => result.medianMs,
  timesReactions: true,
  Stage,
  Results,
};
export default activity;
