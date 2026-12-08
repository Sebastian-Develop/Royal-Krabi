/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { christmasPromotion, isChristmasPromotionActiveAt } from "./christmas-promotion";

describe("Christmas voucher promotion", () => {
  test("exact bonus tiers and minimum voucher value", () => {
    expect(christmasPromotion.tiers.map(tier => [tier.count, tier.bonus])).toEqual([[3, 15], [5, 30], [10, 70]]);
    expect(christmasPromotion.rules[0]).toBe("Jeder gekaufte Gutschein muss mindestens 60 € wert sein.");
  });

  test("examples use the confirmed voucher values and totals", () => {
    expect(christmasPromotion.tiers.map(tier => [tier.exampleVoucherValue, tier.exampleTotal, tier.bonus])).toEqual([[80, 240, 15], [100, 500, 30], [120, 1200, 70]]);
  });

  test("active from 07.12.2026 00:00 through 31.12.2026 23:59:59.999 Berlin", () => {
    expect(isChristmasPromotionActiveAt(new Date("2026-12-06T22:59:59.999Z"))).toBe(false);
    expect(isChristmasPromotionActiveAt(new Date("2026-12-06T23:00:00.000Z"))).toBe(true);
    expect(isChristmasPromotionActiveAt(new Date("2026-12-31T22:59:59.999Z"))).toBe(true);
    expect(isChristmasPromotionActiveAt(new Date("2026-12-31T23:00:00.000Z"))).toBe(false);
  });

  test("exact SEO copy", () => {
    expect(christmasPromotion.seoTitle).toBe("Thaimassage-Gutscheine zu Weihnachten | Royal Krabi Serenity Thaimassage");
    expect(christmasPromotion.seoDescription).toBe("Weihnachts-Gutschein-Special bei Royal Krabi: Bei 3, 5 oder 10 Gutscheinen gibt es bis zu 70 € Bonus. Aktion vom 07. bis 31.12.2026.");
  });
});
