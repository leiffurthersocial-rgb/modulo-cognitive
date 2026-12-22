import { describe, expect, it } from "vitest";
import { position, strikes, type MeditationConfig } from "./engine";

const config = (change: Partial<MeditationConfig> = {}): MeditationConfig => ({
  minutes: 10,
  warmupSeconds: 10,
  intervalMinutes: 0,
  startBell: "bowl",
  endBell: "bell",
  ring: true,
  ...change,
});

describe("strikes", () => {
  it("rings at the start and the end, after the warm-up", () => {
    expect(strikes(config())).toEqual([
      { offset: 10_000, bell: "bowl" },
      { offset: 610_000, bell: "bell" },
    ]);
  });
  it("adds interval bells but never one on top of the end", () => {
    expect(strikes(config({ intervalMinutes: 5, warmupSeconds: 0 })).map((s) => s.offset)).toEqual([0, 300_000, 600_000]);
    expect(strikes(config({ minutes: 7, intervalMinutes: 3, warmupSeconds: 0 })).map((s) => s.offset)).toEqual([
      0, 180_000, 360_000, 420_000,
    ]);
  });
  it("keeps interval bells audible when the start bell is off", () => {
    expect(strikes(config({ startBell: "none", intervalMinutes: 5 }))[1]).toMatchObject({ bell: "chime" });
  });
});

describe("position", () => {
  it("leaves the warm-up out of the meditated time", () => {
    expect(position(config(), 9999)).toMatchObject({ settling: true, meditatedMs: 0, progress: 0 });
    expect(position(config(), 310_000)).toMatchObject({ settling: false, meditatedMs: 300_000, progress: 0.5 });
  });
  it("ends on time and never counts more than was planned", () => {
    expect(position(config(), 609_999).done).toBe(false);
    expect(position(config(), 610_000).done).toBe(true);
    expect(position(config(), 5_000_000)).toMatchObject({ done: true, meditatedMs: 600_000, progress: 1 });
  });
});
