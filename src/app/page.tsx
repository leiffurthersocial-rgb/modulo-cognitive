import type { Metadata } from "next";
import { activities, activitiesByCategory } from "@/activities/registry";
import { GlyphMark } from "@/components/Glyph";
import { DailySession } from "@/components/DailySession";
import { LastMeasure } from "@/components/LastMeasure";
import { categories, daily, home, site } from "@/copy/en";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...pageMetadata("/", site.title, site.description),
  title: { absolute: site.title },
};

export default function HomePage() {
  return (
    <main id="content" className="mx-auto max-w-5xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
      <h1 className="text-display font-semibold">{home.title}</h1>
      <div className="mt-8 sm:mt-12">
        <DailySession
          activities={activities.map(({ id, name, minutes, category, glyph }) => ({ id, name, minutes, category, glyph }))}
          text={daily.home}
        />
        {activitiesByCategory().map(({ category, items }) => (
          <section
            key={category}
            aria-labelledby={category}
            className="border-t border-line py-6 md:grid md:grid-cols-[13rem_1fr] md:gap-8"
          >
            <h2 id={category} className="mb-4 text-soft md:mb-0 md:pt-1">
              {categories[category]}
            </h2>
            <ul className="space-y-8">
              {items.map((a) => (
                <li key={a.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 sm:gap-x-6">
                  <GlyphMark glyph={a.glyph} className="size-12" />
                  <div>
                    <h3 className="text-lead font-semibold">
                      <a href={`/activities/${a.id}`} className="hover:underline">
                        {a.name}
                      </a>
                    </h3>
                    <p className="text-soft">{a.description}</p>
                    <p className="mt-1 flex gap-x-4 text-small text-soft">
                      <span>{home.minutes(a.minutes)}</span>
                      <LastMeasure activity={a.id} unit={a.measure.unit} label={home.last} />
                    </p>
                  </div>
                  <a
                    href={`/activities/${a.id}#start`}
                    className="inline-flex min-h-11 items-center border border-edge px-4 font-semibold transition-colors duration-(--quick) hover:border-accent hover:bg-accent hover:text-on-accent sm:px-6"
                  >
                    {home.start}
                    <span className="sr-only">&nbsp;{a.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
