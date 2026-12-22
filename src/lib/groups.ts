import type { SessionRecord } from "./sessions";

export interface Group {
  key: string;
  /** Field and value for everything that sets this group apart. */
  parts: [field: string, value: unknown][];
  /** Oldest first. */
  sessions: SessionRecord[];
}

/**
 * Splits sessions into those that can be compared with each other. Fields come
 * from the options the session was played with; "input" is the device used.
 * The group played most recently comes first.
 */
export function groupSessions(sessions: readonly SessionRecord[], compareBy: readonly string[]): Group[] {
  const groups = new Map<string, Group>();
  for (const session of [...sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    const config = (session.config ?? {}) as Record<string, unknown>;
    const parts = compareBy.map((f): [string, unknown] => [f, f === "input" ? session.input : config[f]]);
    const key = JSON.stringify(parts);
    const group = groups.get(key) ?? { key, parts, sessions: [] };
    // Setting it again after deleting keeps the map ordered by latest use.
    groups.delete(key);
    groups.set(key, group);
    group.sessions.push(session);
  }
  return [...groups.values()].reverse();
}
