import { activities } from "@/activities/registry";
import { ProgressCharts } from "@/components/ProgressCharts";
import { progress as copy } from "@/copy/en";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/progress", copy.title, copy.description);

export default function ProgressPage() {
  return (
    <main id="content" className="mx-auto max-w-5xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
      <h1 className="text-display font-semibold">{copy.title}</h1>
      <p className="mt-6 max-w-[60ch] text-lead text-soft">{copy.intro}</p>
      <ProgressCharts
        activities={activities.map(({ id, name, measure, shell, compareBy }) => ({ id, name, measure, shell, compareBy }))}
      />
    </main>
  );
}
