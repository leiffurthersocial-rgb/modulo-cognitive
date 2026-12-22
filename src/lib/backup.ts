import type { InputSource, SessionRecord } from "./sessions";
import { parseSettings, type Settings } from "./settings";

/** Raise when the file's shape changes, and keep reading the old ones. */
const BACKUP_VERSION = 1;
const APP = "modulo-cognitive";

export interface Backup {
  settings: Settings;
  sessions: SessionRecord[];
}

export function writeBackup({ settings, sessions }: Backup, now: Date): string {
  return JSON.stringify({ app: APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, sessions }, null, 1);
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const INPUTS: readonly InputSource[] = ["keyboard", "touch", "mouse", "pen", "mixed"];

function readSession(v: unknown): SessionRecord | null {
  if (!isObject(v) || v.version !== 1) return null;
  const { id, activity, startedAt, durationMs, input, config, measure, result } = v;
  const number = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  if (typeof id !== "string" || id === "" || typeof activity !== "string") return null;
  if (!number(startedAt) || !number(durationMs) || !(measure === null || number(measure))) return null;
  if (!isObject(config) || !isObject(result) || !INPUTS.includes(input as InputSource)) return null;
  return { id, version: 1, activity, startedAt, durationMs, input: input as InputSource, config, measure, result };
}

/**
 * Null if the file isn't one of ours, or if any part of it is damaged: a half
 * import would be hard to notice.
 */
export function readBackup(text: string): Backup | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data) || data.app !== APP || data.version !== BACKUP_VERSION) return null;
  if (!Array.isArray(data.sessions) || !isObject(data.settings)) return null;
  const sessions = data.sessions.map(readSession);
  if (sessions.includes(null)) return null;
  return { settings: parseSettings(JSON.stringify(data.settings)), sessions: sessions as SessionRecord[] };
}
