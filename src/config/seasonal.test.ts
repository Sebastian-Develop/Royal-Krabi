import { describe, expect, test } from "bun:test";
import { isSeasonalActiveAt } from "./seasonal";

describe("seasonal Christmas look", () => {
  test("starts 07.12.2026 00:00 Berlin", () => {
    expect(isSeasonalActiveAt(new Date("2026-12-06T22:59:59Z"))).toBe(false);
    expect(isSeasonalActiveAt(new Date("2026-12-06T23:00:00Z"))).toBe(true);
  });
  test("ends after 31.01.2027 23:59 Berlin", () => {
    expect(isSeasonalActiveAt(new Date("2027-01-31T22:59:00Z"))).toBe(true);
    expect(isSeasonalActiveAt(new Date("2027-01-31T23:00:00Z"))).toBe(false);
  });
  test("switch off restores the old design", () => {
    expect(isSeasonalActiveAt(new Date("2026-12-20T12:00:00Z"), false)).toBe(false);
  });
});
