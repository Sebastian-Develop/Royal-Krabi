/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { checkoutDiscount, isTestCode, normalizeDiscountCode, testDiscount } from "./discount";
import { buildOrderLines } from "./shop-checkout";
import { previewTestProduct } from "./shop";

const host = "id-preview--8b969554-43d1-4653-abfd-07ad93d8716c.lovable.app";
const built = buildOrderLines([{ productId: previewTestProduct.id, quantity: 1 }]);
if (!("lines" in built)) throw new Error("Test product missing");
const lines = built.lines;

describe("expired preview-only test discount", () => {
  test("code comparison ignores case and spaces", () => {
    expect(normalizeDiscountCode(" testcode20 ")).toBe("TESTCODE20");
    expect(isTestCode(" testcode20 ")).toBe(true);
  });

  test("empty code leaves the total unchanged", () => {
    expect(checkoutDiscount(lines, "", new Date("2026-12-08T12:00:00Z"), host)).toEqual({ ok: true, discountCents: 0, eligibleCents: 0 });
  });

  test("unknown codes are rejected", () => {
    expect(checkoutDiscount(lines, "UNGUELTIG", new Date("2026-12-08T12:00:00Z"), host)).toMatchObject({ ok: false, error: "Der Rabattcode ist ungültig." });
  });

  test("test code reduces exactly one euro to eighty cents only in its original window", () => {
    expect(checkoutDiscount(lines, testDiscount.code, new Date("2026-11-06T12:00:00Z"), host)).toEqual({ ok: true, discountCents: 20, eligibleCents: 100 });
    expect(checkoutDiscount(lines, testDiscount.code, new Date("2026-12-08T12:00:00Z"), host).ok).toBe(false);
  });

  test("public and local callers cannot redeem the test code", () => {
    for (const hostname of ["localhost", "royalkrabi-thaimassage.de", "www.royalkrabi-thaimassage.de"]) {
      expect(checkoutDiscount(lines, testDiscount.code, new Date("2026-11-06T12:00:00Z"), hostname).ok).toBe(false);
    }
  });
});
