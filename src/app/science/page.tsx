import { SourceList } from "@/components/SourceList";
import { evidenceLabels, science as copy } from "@/copy/en";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/science", copy.title, copy.description);

export default function SciencePage() {
  return (
    <main id="content" className="mx-auto max-w-5xl *:max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
      <h1 className="text-display font-semibold">{copy.title}</h1>
      <p className="mt-6 text-lead">{copy.intro}</p>
      <div className="mt-12 space-y-12">
        {copy.sections.map((section) => (
          <Section key={section.title} title={section.title}>
            {section.paragraphs.map((p) => (
              <p key={p.text}>{p.text}</p>
            ))}
          </Section>
        ))}
        <Section id="labels" title={copy.labels}>
          <p>{copy.labelsBody}</p>
          <dl className="divide-y divide-line border-y border-line">
            {Object.values(evidenceLabels).map((label) => (
              <div key={label.name} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="font-semibold">{label.name}</dt>
                <dd>{label.meaning}</dd>
              </div>
            ))}
          </dl>
          <p>
            <a href="/what-it-trains" className="prose-link">
              {copy.trainsLink}
            </a>
          </p>
        </Section>
        <Section title={copy.timing}>
          <p>{copy.timingBody}</p>
        </Section>
        <Section title={copy.notDiagnostic}>
          <p>{copy.notDiagnosticBody}</p>
        </Section>
        <Section title={copy.sources}>
          <SourceList ids={["simons2016", "melby2016", "rebok2014", "coe2026", "dickens2026", "rowland2014", "cepeda2006"]} />
        </Section>
      </div>
    </main>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-8 space-y-4">
      <h2 className="text-title font-semibold">{title}</h2>
      {children}
    </section>
  );
}
