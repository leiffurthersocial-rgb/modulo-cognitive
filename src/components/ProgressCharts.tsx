"use client";

import { useEffect, useState } from "react";
import type { ActivityMeta } from "@/activities/types";
import { progress as copy } from "@/copy/en";
import { groupSessions, type Group } from "@/lib/groups";
import { allSessions, measuresOf, type SessionRecord } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { Facts } from "./Figure";
import { formatMeasure, formatRange } from "./LastMeasure";
import { TrendChart } from "./TrendChart";

type Item = Pick<ActivityMeta, "id" | "name" | "measure" | "shell" | "compareBy">;
const RECENT = 10;

export function ProgressCharts({ activities }: { activities: Item[] }) {
  const [sessions, setSessions] = useState<SessionRecord[] | "failed" | null>(null);
  useEffect(() => {
    allSessions().then(setSessions, () => setSessions("failed"));
  }, []);

  if (sessions === null) return <p className="mt-12 text-soft">{copy.loading}</p>;
  if (sessions === "failed") return <p className="mt-12">{copy.failed}</p>;
  const played = activities
    .map((activity) => ({
      activity,
      groups: groupSessions(
        sessions.filter((s) => s.activity === activity.id && s.measure !== null),
        activity.compareBy ?? [],
      ),
    }))
    .filter(({ groups }) => groups.length > 0);

  if (played.length === 0) {
    return (
      <p className="mt-12">
        {copy.empty}{" "}
        <a href="/" className="prose-link">
          {copy.emptyAction}
        </a>
      </p>
    );
  }
  return (
    <div className="mt-8 sm:mt-12">
      {played.map(({ activity, groups }) => (
        <Activity key={activity.id} activity={activity} groups={groups} />
      ))}
    </div>
  );
}

const nameOf = ({ parts }: Group) => parts.map(([field, value]) => copy.group(field, value)).join(", ");

function Activity({ activity: { id, name, measure, shell }, groups }: { activity: Item; groups: Group[] }) {
  const [chosen, setChosen] = useState(groups[0]!.key);
  const group = groups.find((g) => g.key === chosen) ?? groups[0]!;
  const values = measuresOf(group.sessions);
  const recent = values.slice(-RECENT);
  const format = (v: number) => formatMeasure(v, measure.unit);
  return (
    <section aria-labelledby={id} className="border-t border-line py-8 md:grid md:grid-cols-[13rem_1fr] md:gap-8">
      <div className="mb-6">
        <h2 id={id} className="text-lead font-semibold">
          <a href={`/activities/${id}`} className="hover:underline">
            {name}
          </a>
        </h2>
        <p className="mt-1 text-small text-soft">
          {measure.label}
          {shell === "timed" && <>. {copy.better[measure.better]}</>}
        </p>
        {groups.length > 1 ? (
          <label className="mt-3 block text-small">
            <span className="sr-only">{copy.show(name)}</span>
            <select
              value={group.key}
              onChange={(event) => setChosen(event.target.value)}
              className="min-h-11 w-full max-w-72 border border-edge bg-surface px-3"
            >
              {groups.map((g) => (
                <option key={g.key} value={g.key}>
                  {nameOf(g)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          group.parts.length > 0 && <p className="mt-1 text-small text-soft">{nameOf(group)}</p>
        )}
      </div>
      <div className="space-y-6">
        <Facts
          items={[
            { label: copy.median, value: format(median(values)) },
            {
              label: copy.range(recent.length),
              value: formatRange(Math.min(...recent), Math.max(...recent), measure.unit, copy.between),
            },
          ]}
        />
        {values.length > 1 ? (
          <TrendChart
            values={values}
            middle={median(values)}
            middleLabel={copy.medianLine}
            title={copy.chartTitle(Math.min(values.length, 30))}
            format={format}
            whole={measure.whole}
          />
        ) : (
          <p className="text-soft">{copy.oneRun}</p>
        )}
      </div>
    </section>
  );
}
