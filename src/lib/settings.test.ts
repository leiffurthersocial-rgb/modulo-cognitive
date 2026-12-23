import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const stored = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => stored.get(k) ?? null,
  setItem: (k: string, v: string) => stored.set(k, v),
  removeItem: (k: string) => stored.delete(k),
});
vi.stubGlobal("document", { documentElement: { dataset: {} } });
const load = async () => {
  vi.resetModules();
  return { ...(await import("./settings")), ...(await import("./sessions")) };
};
const session = (id: string) => ({
  id,
  version: 1 as const,
  activity: "x",
  startedAt: 1,
  durationMs: 1,
  input: "keyboard" as const,
  config: {},
  measure: 1,
  result: {},
});

beforeEach(() => stored.clear());
afterEach(async () => (await load()).clearSessions());

it("stores nothing but settings while tracking is off", async () => {
  const s = await load();
  expect(await s.addSession(session("a"))).toBe(true);
  s.updateConfig("x", { size: 3 });
  s.updateSettings({ tracking: "off" });
  const before = new Map(stored);

  expect(await s.addSession(session("b"))).toBe(false);
  expect(await s.replaceSession({ ...session("a"), measure: 9 })).toBe(false);
  s.updateConfig("x", { size: 7 });
  expect(s.getSettings().configs).toEqual({ x: { size: 7 } });
  expect(stored).toEqual(before);
  expect(await s.listSessions("x")).toEqual([session("a")]);
});

it("never writes choices made while tracking was off, not even with a later setting", async () => {
  const s = await load();
  s.updateConfig("x", { size: 3 });
  s.updateSettings({ tracking: "off" });
  s.updateConfig("x", { size: 7 });
  s.updateSettings({ theme: "dark" });
  expect([...stored.values()].join()).not.toContain("7");
  s.updateSettings({ tracking: "on" });
  expect(s.getSettings()).toMatchObject({ theme: "dark", configs: { x: { size: 3 } } });
  expect([...stored.values()].join()).not.toContain("7");
});

it("stays off after a reload, an import and deleting everything", async () => {
  (await load()).updateSettings({ tracking: "off" });
  const s = await load();
  expect(s.getSettings().tracking).toBe("off");
  s.replaceSettings({ ...s.defaultSettings, theme: "dark" });
  expect(s.getSettings()).toMatchObject({ tracking: "off", theme: "dark" });
  s.clearSettings();
  expect(s.getSettings()).toEqual({ ...s.defaultSettings, tracking: "off" });
  expect((await load()).getSettings().tracking).toBe("off");
});

it("reads settings saved before these options existed", async () => {
  const { parseSettings } = await load();
  expect(parseSettings('{"version":1,"theme":"dark"}')).toMatchObject({ theme: "dark", tracking: "on", dailyOff: [] });
});
