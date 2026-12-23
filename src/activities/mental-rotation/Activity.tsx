"use client";

import type { ActivityModule } from "@/activities/types";
import { Facts, Figure } from "@/components/Figure";
import { PointChart } from "@/components/PointChart";
import { TrendChart } from "@/components/TrendChart";
import { mentalRotation as copy, trialStage } from "@/copy/en";
import { measuresOf } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { TrialStage } from "@/shell/TrialStage";
import { SHAPES, TIMING, generateTrials, score, type RotationConfig, type RotationResult } from "./engine";

/** Drawn about the middle of the shape, so a turn doesn't shift it. */
function Shape({ shape, turn, mirrored }: { shape: number; turn: number; mirrored: boolean }) {
  const cells = SHAPES[shape]!;
  const middle = (axis: 0 | 1) => (Math.max(...cells.map((c) => c[axis])) + 1) / 2;
  return (
    <svg viewBox="-2.3 -2.3 4.6 4.6" className="min-w-0 flex-1" aria-hidden>
      <g transform={`rotate(${turn}) scale(${mirrored ? -1 : 1} 1) translate(${-middle(0)} ${-middle(1)})`}>
        {cells.map(([x, y]) => (
          <rect key={`${x}${y}`} x={x + 0.03} y={y + 0.03} width="0.94" height="0.94" className="fill-ink" />
        ))}
      </g>
    </svg>
  );
}

const Stage: ActivityModule<RotationConfig, RotationResult>["Stage"] = (props) => (
  <TrialStage
    stage={props}
    trials={(seed) => generateTrials(seed, props.config)}
    timing={props.mode === "practice" ? { ...TIMING, feedbackMs: 1200 } : TIMING}
    buttons={[
      { action: "same", label: copy.actions.same },
      { action: "mirrored", label: copy.actions.mirrored },
    ]}
    render={({ trial, phase }) => (
      <div role="img" aria-label={copy.stage} className="flex h-[min(46vw,42dvh)] w-full items-center justify-center gap-4">
        {phase !== "gap" ? (
          <>
            <Shape shape={trial.shape} turn={0} mirrored={false} />
            <Shape shape={trial.shape} turn={trial.turn} mirrored={trial.mirrored} />
          </>
        ) : (
          <span className="size-1.5 bg-edge" />
        )}
      </div>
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

const Results: ActivityModule<RotationConfig, RotationResult>["Results"] = ({ result, previous }) => {
  const earlier = measuresOf(previous);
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
          { label: copy.early, value: `${result.early}` },
          ...(result.misses > 0 ? [{ label: copy.misses, value: `${result.misses}` }] : []),
          ...(earlier.length > 0 ? [{ label: copy.usual, value: copy.seconds(median(earlier)) }] : []),
        ]}
      />
      <PointChart
        points={result.byAngle.map((p) => ({ x: p.angle, y: p.medianMs, label: copy.angle(p.angle) }))}
        title={copy.chartTitle}
        summary={result.byAngle
          .map((p) => copy.chartItem(p.angle, p.medianMs === null ? null : copy.seconds(p.medianMs)))
          .join(", ")}
        format={copy.seconds}
      />
      {earlier.length > 0 && result.medianMs !== null && (
        <TrendChart
          values={[...earlier, result.medianMs]}
          middle={median(earlier)}
          title={copy.trendTitle}
          format={copy.seconds}
        />
      )}
    </div>
  );
};

const activity: ActivityModule<RotationConfig, RotationResult> = {
  parseConfig: () => ({ trials: 40 }),
  practiceConfig: () => ({ trials: 8 }),
  measure: (result) => result.medianMs,
  timesReactions: true,
  Stage,
  Results,
};
export default activity;
