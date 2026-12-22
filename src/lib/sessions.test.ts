import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { addSession, clearSessions, listSessions, type SessionRecord } from "./sessions";

const record = (id: string, activity: string, startedAt: number): SessionRecord => ({
  id,
  version: 1,
  activity,
  startedAt,
  durationMs: 1,
  input: "keyboard",
  config: {},
  measure: 250,
  result: { times: [250] },
});

beforeEach(clearSessions);

it("returns one activity's sessions, oldest first", async () => {
  await addSession(record("b", "x", 2));
  await addSession(record("a", "x", 1));
  await addSession(record("c", "x-other", 1));
  expect((await listSessions("x")).map((s) => s.id)).toEqual(["a", "b"]);
});

it("refuses to overwrite a session", async () => {
  await addSession(record("a", "x", 1));
  await expect(addSession(record("a", "x", 2))).rejects.toBeTruthy();
  expect(await listSessions("x")).toHaveLength(1);
});

it("deletes everything", async () => {
  await addSession(record("a", "x", 1));
  await clearSessions();
  expect(await listSessions("x")).toEqual([]);
});
