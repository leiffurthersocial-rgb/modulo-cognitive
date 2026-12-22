"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ActivityModule, StageProps } from "@/activities/types";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { Figure } from "@/components/Figure";
import { TrendChart } from "@/components/TrendChart";
import { nBack as copy } from "@/copy/en";
import { getAudio, audioTimeAt, loadClip, playClip, unlockAudio, type Clip } from "@/lib/audio";
import type { SessionRecord } from "@/lib/sessions";
import { median } from "@/lib/stats";
import { startFrameLoop } from "@/lib/timing";
import { ResponseButton } from "@/shell/ResponseButton";
import { useStageInput } from "@/shell/useStageInput";
import {
  LURES,
  MAX_LEVEL,
  MIN_LEVEL,
  NBackEngine,
  SCORED_TRIALS,
  TARGETS,
  streamsOf,
  type Mode,
  type NBackConfig,
  type NBackResult,
  type Stream,
} from "./engine";

/** One letter from each group that sounds alike, so none can be misheard. */
const LETTERS = ["h", "i", "k", "l", "o", "q", "r", "t"];
/** The eight squares around the centre. */
const CELLS = [0, 1, 2, 3, 5, 6, 7, 8];
const LEAD_IN_MS = 800;
const SCHEDULE_AHEAD_MS = 250;
const FIRST_LEVEL = 2;

let clips: Promise<Clip[]> | null = null;
function loadLetters() {
  clips ??= Promise.all(LETTERS.map((letter) => loadClip(`/letters/${letter}.mp3`))).catch((error) => {
    clips = null;
    throw error;
  });
  return clips;
}

interface View {
  cell: number | null;
  answered: Partial<Record<Stream, boolean>>;
  feedback: string[];
}
const blank: View = { cell: null, answered: {}, feedback: [] };

function Stage({ config, mode, seed, running, keys, onPause, onFinish }: StageProps<NBackConfig, NBackResult>) {
  const engine = useRef<NBackEngine | null>(null);
  const attempt = useRef(0);
  const [view, setView] = useState<View>(blank);
  const [problem, setProblem] = useState(false);
  const streams = streamsOf(config.mode);
  const audible = config.mode !== "position";

  useEffect(() => {
    if (audible) loadLetters().catch(() => setProblem(true));
  }, [audible]);

  const respond = (stream: Stream) => {
    if (engine.current?.respond(stream)) {
      setView((v) => ({ ...v, answered: { ...v.answered, [stream]: true } }));
    }
  };
  const { pointerProps, inputUsed } = useStageInput(running, keys, (action) => respond(action as Stream));

  const latest = useRef({ onFinish, onPause, inputUsed });
  useEffect(() => {
    latest.current = { onFinish, onPause, inputUsed };
  });

  useEffect(() => {
    if (!running) return;
    let stop = () => {};
    let cancelled = false;
    const scheduled = new Set<AudioBufferSourceNode>();

    const run = (letters: Clip[] | null) => {
      if (cancelled) return;
      // What was in memory is lost after a pause, so every start is a new block.
      const e = new NBackEngine(config, seed + attempt.current);
      attempt.current += 1;
      engine.current = e;
      e.begin(performance.now() + LEAD_IN_MS);
      let spoken = 0;
      stop = startFrameLoop((now) => {
        if (letters && spoken < e.length && e.dueAt(spoken) - now < SCHEDULE_AHEAD_MS) {
          const clip = letters[e.sequences.letter![spoken]!]!;
          const node = playClip(clip, audioTimeAt(getAudio(), e.dueAt(spoken)));
          scheduled.add(node);
          node.onended = () => scheduled.delete(node);
          spoken += 1;
        }
        const before = e.trial;
        if (!e.frame(now)) return;
        const isNew = e.trial !== before;
        const place = e.sequences.position?.[e.trial];
        // Rendered now, inside the frame, so it is painted with this frame.
        flushSync(() =>
          setView((v) => ({
            cell: e.lit && place !== undefined ? CELLS[place]! : null,
            answered: isNew ? {} : v.answered,
            feedback:
              mode === "practice" && isNew && before >= 0
                ? e.streams.map((s) => copy.verdicts[e.verdict(s, before)](copy.streams[s]))
                : isNew
                  ? []
                  : v.feedback,
          })),
        );
        if (e.done) {
          stop();
          latest.current.onFinish(e.result(), latest.current.inputUsed());
        }
      });
    };

    if (audible) loadLetters().then(run, () => setProblem(true));
    else run(null);
    return () => {
      cancelled = true;
      stop();
      scheduled.forEach((node) => node.stop());
      setView(blank);
    };
  }, [running, config, mode, seed, audible]);

  return (
    <div className="mx-auto flex size-full max-w-2xl flex-col items-center px-4 pt-14 pb-[max(1rem,env(safe-area-inset-bottom))] select-none">
      <p className="text-soft">{copy.level(config.level)}</p>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <div role="img" aria-label={copy.grid} className="grid size-[min(76vw,46dvh)] grid-cols-3 grid-rows-3 gap-[2%]">
          {Array.from({ length: 9 }, (_, cell) =>
            cell === 4 ? (
              <div key={cell} className="grid place-items-center">
                <div className="size-2 bg-edge" />
              </div>
            ) : (
              <div
                key={cell}
                data-testid="cell"
                data-lit={view.cell === cell || undefined}
                className="bg-empty data-lit:bg-accent"
              />
            ),
          )}
        </div>
      </div>
      <p className="min-h-14 text-center text-soft" role="status">
        {problem ? copy.soundFailed : view.feedback.map((line) => <span key={line} className="block">{line}</span>)}
      </p>
      <div className="flex w-full gap-3">
        {streams.map((stream) => (
          <ResponseButton
            key={stream}
            keyCode={keys[stream]}
            active={view.answered[stream]}
            onRespond={() => respond(stream)}
            pointer={pointerProps(stream)}
          >
            {copy.match[stream]}
          </ResponseButton>
        ))}
      </div>
    </div>
  );
}

const Results: ActivityModule<NBackConfig, NBackResult>["Results"] = ({ result, config, previous }) => {
  const comparable = previous
    .filter((s) => (s.config as NBackConfig).mode === config.mode)
    .map((s) => s.measure);
  const rows = Object.entries(result.scores);
  return (
    <div className="space-y-12">
      <Figure value={`${result.level}`} unit={copy.unit} label={copy.modes[config.mode]} />
      <table className="w-full max-w-xl text-left">
        <thead className="text-small text-soft">
          <tr className="border-b border-line *:pb-2 *:font-normal">
            <td />
            <th scope="col">{copy.hits}</th>
            <th scope="col">{copy.misses}</th>
            <th scope="col">{copy.falseAlarms}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([stream, score]) => (
            <tr key={stream} className="border-b border-line *:py-3">
              <th scope="row" className="font-normal">
                {copy.streams[stream as Stream]}
              </th>
              <td className="font-semibold">{copy.outOf(score.hits, score.targets)}</td>
              <td className="font-semibold">{score.misses}</td>
              <td className="font-semibold">{copy.outOf(score.falseAlarms, score.others)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {config.adaptive && <p className="text-lead">{copy.next(result.level, result.nextLevel)}</p>}
      {comparable.length > 0 && (
        <TrendChart
          values={[...comparable, result.level]}
          middle={median(comparable)}
          title={copy.trendTitle}
          format={(n) => `${Math.round(n * 10) / 10}`}
          whole
        />
      )}
    </div>
  );
};

function levelFrom(previous: SessionRecord[], mode: Mode) {
  const last = previous.findLast((s) => (s.config as NBackConfig).mode === mode);
  return (last?.result as NBackResult | undefined)?.nextLevel ?? FIRST_LEVEL;
}

const activity: ActivityModule<NBackConfig, NBackResult> = {
  parseConfig: (stored) => {
    const s = (stored ?? {}) as Partial<NBackConfig>;
    return {
      mode: s.mode === "letter" || s.mode === "dual" ? s.mode : "position",
      adaptive: s.adaptive !== false,
      level:
        typeof s.level === "number" && s.level >= MIN_LEVEL && s.level <= MAX_LEVEL ? Math.round(s.level) : FIRST_LEVEL,
      scoredTrials: SCORED_TRIALS,
      targets: TARGETS,
      lures: LURES,
    };
  },
  prepare: (config, previous) =>
    config.adaptive ? { ...config, level: levelFrom(previous, config.mode) } : config,
  practiceConfig: (config) => ({ ...config, scoredTrials: 8, targets: 3, lures: 1 }),
  measure: (result) => result.level,
  instructions: (config) => copy.instructions(config.mode, config.level),
  label: (config) => copy.level(config.level),
  pausedNote: copy.pausedNote,
  needsSound: (config) => config.mode !== "position",
  Adjust: ({ config, onChange }) => (
    <>
      <Choice
        label={copy.mode}
        value={config.mode}
        options={(Object.keys(copy.modes) as Mode[]).map((value) => ({ value, label: copy.modes[value] }))}
        onChange={(mode) => onChange({ ...config, mode })}
      >
        {config.mode !== "position" && (
          <div className="mt-3">
            <p className="max-w-[60ch] text-soft">{copy.soundNote}</p>
            <Button
              className="mt-3"
              onClick={() => {
                unlockAudio();
                void loadLetters().then((letters) => playClip(letters[2]!, getAudio().currentTime));
              }}
            >
              {copy.testSound}
            </Button>
          </div>
        )}
      </Choice>
      <Choice
        label={copy.difficulty}
        value={config.adaptive}
        options={[
          { value: true, label: copy.adaptive },
          { value: false, label: copy.fixed },
        ]}
        onChange={(adaptive) => onChange({ ...config, adaptive })}
      />
      {!config.adaptive && (
        <Choice
          label={copy.steps}
          value={config.level}
          options={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: n, label: `${n}` }))}
          onChange={(level) => onChange({ ...config, level })}
        />
      )}
    </>
  ),
  Stage,
  Results,
};

export default activity;
