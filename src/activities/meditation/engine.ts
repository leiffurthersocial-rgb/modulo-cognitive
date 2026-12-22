import type { BellName } from "@/lib/bells";

export interface MeditationConfig {
  minutes: number;
  warmupSeconds: number;
  /** 0 for none. */
  intervalMinutes: number;
  startBell: BellName;
  endBell: BellName;
  ring: boolean;
}

export interface MeditationResult {
  meditatedMs: number;
  plannedMs: number;
  completed: boolean;
  note: string;
}

export interface Strike {
  /** Milliseconds after the start of the warm-up. */
  offset: number;
  bell: BellName;
}

export const plannedMs = (config: MeditationConfig) => config.minutes * 60_000;

/** Every bell of the session. Interval bells never fall on the end. */
export function strikes(config: MeditationConfig): Strike[] {
  const start = config.warmupSeconds * 1000;
  const length = plannedMs(config);
  const list: Strike[] = [{ offset: start, bell: config.startBell }];
  if (config.intervalMinutes > 0) {
    const bell = config.startBell === "none" ? "chime" : config.startBell;
    for (let t = config.intervalMinutes * 60_000; t < length; t += config.intervalMinutes * 60_000) {
      list.push({ offset: start + t, bell });
    }
  }
  list.push({ offset: start + length, bell: config.endBell });
  return list;
}

/** Where the session stands, from the time since the warm-up began. */
export function position(config: MeditationConfig, sinceStart: number) {
  const inSession = sinceStart - config.warmupSeconds * 1000;
  const length = plannedMs(config);
  return {
    settling: inSession < 0,
    meditatedMs: Math.min(length, Math.max(0, inSession)),
    progress: Math.min(1, Math.max(0, inSession / length)),
    done: inSession >= length,
  };
}
