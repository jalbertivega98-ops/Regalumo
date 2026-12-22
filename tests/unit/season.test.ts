import { describe, expect, it } from "vitest";
import { isChristmasDecorSeason } from "@/lib/season";

describe("decoración de Navidad", () => {
  it("se ve del 1 de diciembre al 6 de enero (hora de Madrid)", () => {
    expect(isChristmasDecorSeason(new Date("2026-12-01T00:30:00+01:00"))).toBe(true);
    expect(isChristmasDecorSeason(new Date("2026-12-25T12:00:00+01:00"))).toBe(true);
    expect(isChristmasDecorSeason(new Date("2027-01-06T23:30:00+01:00"))).toBe(true);
  });
  it("desaparece sola el 7 de enero y no está en noviembre", () => {
    expect(isChristmasDecorSeason(new Date("2027-01-07T00:10:00+01:00"))).toBe(false);
    expect(isChristmasDecorSeason(new Date("2026-11-30T23:30:00+01:00"))).toBe(false);
    expect(isChristmasDecorSeason(new Date("2026-07-15T12:00:00+02:00"))).toBe(false);
  });
});
