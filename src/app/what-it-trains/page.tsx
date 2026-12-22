import { activities } from "@/activities/registry";
import { TrainsPanel } from "@/components/TrainsPanel";
import { whatItTrains as copy } from "@/copy/en";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/what-it-trains", copy.title, copy.description);

export default function WhatItTrainsPage() {
  return (
    <main id="content" className="mx-auto max-w-5xl *:max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
      <h1 className="text-display font-semibold">{copy.title}</h1>
      {activities.map((meta) => (
        <section key={meta.id} id={meta.id} aria-labelledby={`${meta.id}-title`} className="mt-12">
          <h2 id={`${meta.id}-title`} className="mb-4 text-title font-semibold">
            <a href={`/activities/${meta.id}`} className="hover:underline">
              {meta.name}
            </a>
          </h2>
          <TrainsPanel meta={meta} />
        </section>
      ))}
    </main>
  );
}
