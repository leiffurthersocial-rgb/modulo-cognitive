"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { Facts, Figure } from "@/components/Figure";
import { GlyphMark, LogoMark } from "@/components/Glyph";
import { Key } from "@/components/Key";
import { TrendChart } from "@/components/TrendChart";
import { UnitPlot } from "@/components/UnitPlot";
import { median, quantile } from "@/lib/stats";

// Drafts for all sixteen, so the set can be judged together. Each moves into
// its activity's meta.ts when that activity is built.
const glyphs: [string, string][] = [
  ["N-back", "#....#..."],
  ["Digit span", "#..##.###"],
  ["Block span", "##..#..##"],
  ["Simple reaction time", "....#...."],
  ["Choice reaction time", "...#.#..."],
  ["Go / No-go", "####.####"],
  ["Stroop", "##.##...#"],
  ["Flanker", "...###..."],
  ["Object tracking", ".#.#....#"],
  ["Task switching", "##.....##"],
  ["Mental rotation", "#..#..##."],
  ["Mental arithmetic", ".#.###.#."],
  ["Schulte grid", "########."],
  ["Keep Writing", "#####...."],
  ["Meditation timer", ".#.#.#.#."],
  ["Breathing pacer", "#.#...#.#"],
];
const colours = [
  ["surface", "bg-surface"],
  ["raised", "bg-raised"],
  ["empty", "bg-empty"],
  ["line", "bg-line"],
  ["edge", "bg-edge"],
  ["soft", "bg-soft"],
  ["ink", "bg-ink"],
  ["accent", "bg-accent"],
  ["accent-strong", "bg-accent-strong"],
];
const times = [243, 262, 251, 288, 259, 312, 247, 266, 271, 258];
const runs = [301, 288, 292, 276, 281, 269, 274, 262];
const ms = (n: number) => `${Math.round(n)} ms`;

export default function DesignPage() {
  const [size, setSize] = useState(10);
  return (
    <main id="content" className="mx-auto max-w-5xl space-y-16 px-5 py-14 sm:px-8">
      <header className="flex items-center gap-6">
        <LogoMark className="size-20" />
        <h1 className="text-display font-semibold">Design</h1>
      </header>
      <Section title="Colour">
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-9">
          {colours.map(([name, style]) => (
            <li key={name} className="text-small">
              <div className={`mb-2 aspect-square border border-line ${style}`} />
              {name}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Type">
        <p className="text-figure font-medium">1,268</p>
        <p className="text-display font-semibold">Display: Simple reaction time</p>
        <p className="text-title font-semibold">Title: What this trains</p>
        <p className="text-lead">Lead: Respond the moment a square fills.</p>
        <p>Body: Watch the centre square. After a wait of 1.5 to 4 seconds, it fills.</p>
        <p className="text-small text-soft">Small: Saved on this device.</p>
      </Section>
      <Section title="Glyphs">
        <ul className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {glyphs.map(([name, glyph]) => (
            <li key={name}>
              <GlyphMark glyph={glyph} className="mb-3 size-16" />
              {name}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Controls">
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary">Start</Button>
          <Button>Practise first</Button>
          <Button variant="primary" disabled>
            Start
          </Button>
          <Button variant="quiet">What this trains</Button>
          <p>
            Press <Key>Space</Key> or <Key>F</Key>
          </p>
        </div>
        <Choice
          label="Trials"
          value={size}
          options={[10, 20, 30].map((n) => ({ value: n, label: `${n}` }))}
          onChange={setSize}
        />
      </Section>
      <Section title="Stimulus">
        <div className="flex flex-wrap gap-8 sm:gap-16">
          {[false, true].map((lit) => (
            <div key={`${lit}`} className="grid size-36 sm:size-48 grid-cols-3 grid-rows-3 gap-[2%]">
              {Array.from({ length: 9 }, (_, cell) => (
                <div
                  key={cell}
                  data-lit={(lit && cell === 4) || undefined}
                  className={`data-lit:border-accent data-lit:bg-accent ${cell === 4 ? "border-2 border-edge" : "bg-empty"}`}
                />
              ))}
            </div>
          ))}
        </div>
      </Section>
      <Section title="Results">
        <Figure value="262" unit="ms" label="Median of 10" />
        <Facts
          items={[
            { label: "Middle half", value: "252–270 ms" },
            { label: "False starts", value: "1" },
            { label: "Earlier median with the keyboard", value: "276 ms" },
          ]}
        />
        <UnitPlot
          values={times}
          low={quantile(times, 0.25)}
          high={quantile(times, 0.75)}
          title={`Each square is one trial, median ${ms(median(times))}`}
          summary="Sample data"
          format={ms}
        />
        <TrendChart values={runs} middle={median(runs.slice(0, -1))} title="Your runs with the keyboard" format={ms} />
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-6 border-t border-line pt-6">
      <h2 className="text-title font-semibold">{title}</h2>
      {children}
    </section>
  );
}
