import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sources } from "@/copy/sources";
import { activities, categoryOrder } from "./registry";

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe("registry", () => {
  it("has unique ids and glyphs", () => {
    expect(new Set(activities.map((a) => a.id)).size).toBe(activities.length);
    expect(new Set(activities.map((a) => a.glyph)).size).toBe(activities.length);
  });

  describe.each(activities.map((a) => [a.id, a] as const))("%s", (id, a) => {
    it("lives in a folder with the same name", () => {
      for (const file of ["engine.ts", "Activity.tsx"]) {
        expect(existsSync(new URL(`./${id}/${file}`, import.meta.url))).toBe(true);
      }
    });
    it("has a nine-cell glyph and a listed category", () => {
      expect(a.glyph).toMatch(/^[#.]{9}$/);
      expect(categoryOrder).toContain(a.category);
    });
    it("explains what it trains in under 120 words, with known sources", () => {
      expect(words(Object.values(a.trains).join(" "))).toBeLessThan(120);
      for (const source of a.sources) expect(sources).toHaveProperty(source);
    });
    it("only refers to keys it defines", () => {
      const ids = a.actions.map((action) => action.id);
      for (const [, key] of a.instructions.join(" ").matchAll(/\{(\w+)\}/g)) expect(ids).toContain(key);
    });
  });
});
