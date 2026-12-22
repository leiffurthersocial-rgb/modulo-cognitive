import { describe, expect, it } from "vitest";
import { readBackup, writeBackup } from "./backup";
import { groupSessions } from "./groups";
import type { SessionRecord } from "./sessions";
import { defaultSettings } from "./settings";

const session = (change: Partial<SessionRecord> = {}): SessionRecord => ({
  id: "a",
  version: 1,
  activity: "schulte",
  startedAt: 1,
  durationMs: 2,
  input: "touch",
  config: { size: 5 },
  measure: 30,
  result: {},
  ...change,
});

describe("backup", () => {
  const backup = { settings: { ...defaultSettings, theme: "dark" as const }, sessions: [session(), session({ id: "b", measure: null })] };
  const text = writeBackup(backup, new Date(0));

  it("reads back what it wrote", () => {
    expect(readBackup(text)).toEqual(backup);
  });
  it.each([
    ["other text", "hello"],
    ["other JSON", "[]"],
    ["another app", text.replace("modulo-cognitive", "x")],
    ["a newer version", text.replace('"version": 1', '"version": 2')],
    ["a damaged session", text.replace('"measure": 30', '"measure": "30"')],
    ["a session without options", text.replace(/"config": \{\s*"size": 5\s*\}/, '"config": null')],
  ])("refuses %s", (_, bad) => {
    expect(bad).not.toBe(text);
    expect(readBackup(bad)).toBeNull();
  });
});

describe("groupSessions", () => {
  it("keeps what can't be compared apart, latest group first", () => {
    const groups = groupSessions(
      [
        session({ id: "1", startedAt: 1 }),
        session({ id: "4", startedAt: 4 }),
        session({ id: "2", startedAt: 2, config: { size: 3 } }),
        session({ id: "3", startedAt: 3, input: "keyboard" }),
      ],
      ["size", "input"],
    );
    expect(groups.map((g) => g.sessions.map((s) => s.id))).toEqual([["1", "4"], ["3"], ["2"]]);
    expect(groups[0]!.parts).toEqual([["size", 5], ["input", "touch"]]);
  });
  it("is one group if everything compares", () => {
    expect(groupSessions([session(), session({ config: null })], [])).toHaveLength(1);
    expect(groupSessions([], [])).toEqual([]);
  });
});
