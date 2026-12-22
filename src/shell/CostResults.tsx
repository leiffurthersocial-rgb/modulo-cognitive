"use client";

import { Facts, Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { costResults as copy } from "@/copy/en";
import { median } from "@/lib/stats";
import type { ConditionScore, CostResult } from "@/lib/trials";

/** Results for tasks whose measure is one median minus another. */
export function CostResults({
  result,
  previous,
  label,
  easy,
  hard,
}: {
  result: CostResult;
  /** Costs of earlier runs that can be compared with this one. */
  previous: number[];
  label: string;
  easy: string;
  hard: string;
}) {
  const row = (name: string, s: ConditionScore) => (
    <tr className="border-b border-line *:py-3">
      <th scope="row" className="pr-4 font-normal">
        {name}
      </th>
      <td className="font-semibold">{s.medianMs === null ? copy.none : copy.ms(s.medianMs)}</td>
      <td className="font-semibold">{copy.outOf(s.correct, s.total)}</td>
    </tr>
  );
  return (
    <div className="space-y-12">
      {result.costMs === null ? (
        <p className="max-w-[60ch] text-lead">{copy.tooFew}</p>
      ) : (
        <div>
          <Figure value={copy.signed(result.costMs)} unit="ms" label={label} />
          {result.costMs <= 0 && <p className="mt-6 max-w-[60ch] text-soft">{copy.negative}</p>}
        </div>
      )}
      <table className="w-full max-w-xl text-left">
        <thead className="text-small text-soft">
          <tr className="border-b border-line *:pr-4 *:pb-2 *:font-normal">
            <td />
            <th scope="col">{copy.median}</th>
            <th scope="col">{copy.correct}</th>
          </tr>
        </thead>
        <tbody>
          {row(easy, result.easy)}
          {row(hard, result.hard)}
        </tbody>
      </table>
      <Facts
        items={[
          { label: copy.early, value: `${result.early}` },
          ...(result.misses > 0 ? [{ label: copy.misses, value: `${result.misses}` }] : []),
          ...(previous.length > 0 ? [{ label: copy.usual, value: copy.ms(median(previous)) }] : []),
        ]}
      />
      {previous.length > 0 && result.costMs !== null && (
        <TrendChart
          values={[...previous, result.costMs]}
          middle={median(previous)}
          title={copy.trendTitle}
          format={copy.ms}
        />
      )}
    </div>
  );
}
