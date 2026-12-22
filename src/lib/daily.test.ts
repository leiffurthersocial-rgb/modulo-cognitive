import { expect, it } from "vitest";
import { activities } from "@/activities/registry";
import { dailyPlan, dayNumber } from "./daily";

const year = Array.from({ length: 365 }, (_, i) => dailyPlan(activities, 20_000 + i));

it("is three or four activities from different categories, about ten minutes in all", () => {
  for (const plan of year) {
    expect([3, 4]).toContain(plan.length);
    expect(new Set(plan.map((a) => a.category)).size).toBe(plan.length);
    const minutes = plan.reduce((sum, a) => sum + a.minutes, 0);
    expect(minutes).toBeGreaterThanOrEqual(7);
    expect(minutes).toBeLessThanOrEqual(12);
  }
});

it("reaches every activity and doesn't repeat itself from one day to the next", () => {
  expect(new Set(year.slice(0, 60).flat().map((a) => a.id)).size).toBe(activities.length);
  year.slice(1).forEach((plan, i) => expect(plan.map((a) => a.id)).not.toEqual(year[i]!.map((a) => a.id)));
});

it("changes at local midnight", () => {
  const before = dayNumber(new Date(2026, 4, 1, 23, 59));
  expect(dayNumber(new Date(2026, 4, 2, 0, 0))).toBe(before + 1);
  expect(dayNumber(new Date(2026, 4, 1, 0, 0))).toBe(before);
});
