import type { ActivityMeta } from "@/activities/types";
import { evidenceLabels, trainsPanel as copy } from "@/copy/en";
import { SourceList } from "./SourceList";

export function TrainsPanel({ meta }: { meta: ActivityMeta }) {
  const rows = [
    [copy.skill, meta.trains.skill],
    [copy.dailyLife, meta.trains.dailyLife],
    [copy.evidence, meta.trains.evidence],
    [copy.howToUse, meta.trains.howToUse],
  ] as const;
  return (
    <div>
      <dl className="divide-y divide-line border-y border-line">
        {rows.map(([term, text]) => (
          <div key={term} className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6">
            <dt className="font-semibold">{term}</dt>
            <dd>
              {term === copy.evidence && (
                <a href="/science#labels" className="mb-1 inline-block font-medium prose-link">
                  {evidenceLabels[meta.evidence].name}
                </a>
              )}
              <p>{text}</p>
            </dd>
          </div>
        ))}
      </dl>
      {meta.sources.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 font-semibold">{copy.sources}</h3>
          <SourceList ids={meta.sources} />
        </>
      )}
    </div>
  );
}
