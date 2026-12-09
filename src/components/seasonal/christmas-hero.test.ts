import { describe, expect, test } from "bun:test";
import { isSeasonalHeroActiveAt, SEASONAL_ENABLED } from "./ChristmasHero";

describe("ChristmasHero seasonal window (07.12.2026 – 31.01.2027 Europe/Berlin)", () => {
  test("is enabled by configuration", () => {
    expect(SEASONAL_ENABLED).toBe(true);
  });

  test("is inactive one second before 07.12.2026 00:00 Berlin", () => {
    expect(isSeasonalHeroActiveAt(new Date("2026-12-06T22:59:59Z"))).toBe(false);
  });

  test("is active at 07.12.2026 00:00 Berlin and during January 2027", () => {
    expect(isSeasonalHeroActiveAt(new Date("2026-12-06T23:00:00Z"))).toBe(true);
    expect(isSeasonalHeroActiveAt(new Date("2026-12-24T12:00:00Z"))).toBe(true);
    expect(isSeasonalHeroActiveAt(new Date("2027-01-31T22:59:59Z"))).toBe(true);
  });

  test("is inactive after 31.01.2027 23:59:59 Berlin", () => {
    expect(isSeasonalHeroActiveAt(new Date("2027-01-31T23:00:00Z"))).toBe(false);
  });
});