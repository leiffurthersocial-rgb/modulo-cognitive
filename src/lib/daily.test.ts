import { expect, it } from "vitest";
import { activities } from "@/activities/registry";
import { dailyChoices, dailyPlan, dayNumber } from "./daily";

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

it("makes do with whatever is left on", () => {
  const ids = activities.map((a) => a.id);
  for (let kept = 1; kept <= ids.length; kept += 1) {
    for (let from = 0; from < ids.length; from += 1) {
      const on = Array.from({ length: kept }, (_, i) => ids[(from + i * 3) % ids.length]!);
      const choices = dailyChoices(activities, ids.filter((id) => !on.includes(id)));
      for (let day = 20_000; day < 20_040; day += 1) {
        const plan = dailyPlan(choices, day);
        expect(plan.length).toBeGreaterThanOrEqual(1);
        expect(plan.length).toBeLessThanOrEqual(4);
        expect(new Set(plan).size).toBe(plan.length);
        expect(plan.every((a) => on.includes(a.id))).toBe(true);
      }
    }
  }
});
