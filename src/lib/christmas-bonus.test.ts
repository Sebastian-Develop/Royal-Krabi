import { describe, expect, test } from "bun:test";
import { christmasBonusLines, christmasBonusProgressText, christmasBonusState, countQualifyingVouchers } from "./christmas-bonus";
import { shopProducts } from "./shop";
import { isValueVoucher } from "./value-voucher";

const inPromo = new Date("2026-12-15T12:00:00Z");
const voucher80 = shopProducts.find(p => p.kind === "voucher" && !isValueVoucher(p) && (p.price ?? 0) >= 60)!;
const cheap = shopProducts.find(p => p.kind === "voucher" && !isValueVoucher(p) && p.price !== null && p.price < 60);
const pass = shopProducts.find(p => p.kind === "five")!;
const line = (p: typeof voucher80, quantity: number) => ({ productId: p.id, kind: p.kind, quantity, unitPriceCents: Math.round((p.price ?? 0) * 100) });
const bonusFor = (n: number) => christmasBonusLines([line(voucher80, n)], inPromo)[0]?.unitPriceCents === 0 ? christmasBonusState([line(voucher80, n)], inPromo).tier?.bonus ?? 0 : 0;

describe("Weihnachts-Bonus", () => {
  test.each([[2, 0], [3, 15], [4, 15], [5, 30], [9, 30], [10, 70], [12, 70]])("%i Gutscheine → %i € (nur höchste Stufe)", (n, bonus) => {
    expect(bonusFor(n)).toBe(bonus);
  });
  test("Bonus ist eine zusätzliche 0-€-Position", () => {
    expect(christmasBonusLines([line(voucher80, 12)], inPromo)).toEqual([{ productId: "weihnachts-bonus-70", name: "Weihnachts-Bonusgutschein 70 €", kind: "bonus", quantity: 1, unitPriceCents: 0, subtotalCents: 0 }]);
  });
  test("Gutscheine unter 60 € zählen nicht", () => {
    if (!cheap) return;
    expect(countQualifyingVouchers([line(cheap, 5)])).toBe(0);
    expect(countQualifyingVouchers([line(cheap, 5), line(voucher80, 2)])).toBe(2);
  });
  test("Testartikel, Royalpass und Wunschbetrag zählen nicht", () => {
    const test1 = shopProducts.find(p => p.kind === "test")!;
    const value = shopProducts.find(p => isValueVoucher(p))!;
    expect(countQualifyingVouchers([line(test1, 10), line(pass, 10), { productId: value.id, kind: "voucher", quantity: 10, unitPriceCents: 10000 }])).toBe(0);
    expect(christmasBonusState([line(voucher80, 2), line(pass, 3), line(test1, 1)], inPromo).tier).toBeNull();
    expect(christmasBonusState([line(voucher80, 3), line(pass, 3)], inPromo).tier?.bonus).toBe(15);
  });
  test("Manipulierte Preise zählen nicht: Zählung über Katalogprodukt und Preis", () => {
    expect(countQualifyingVouchers([{ productId: "erfunden", kind: "voucher", quantity: 10, unitPriceCents: 9000 }])).toBe(0);
  });
  test("vor und nach dem Aktionszeitraum kein Bonus", () => {
    expect(christmasBonusLines([line(voucher80, 10)], new Date("2026-12-06T22:59:59Z"))).toEqual([]);
    expect(christmasBonusLines([line(voucher80, 10)], new Date("2026-12-06T23:00:00Z"))).toHaveLength(1);
    expect(christmasBonusLines([line(voucher80, 10)], new Date("2026-12-31T22:59:59Z"))).toHaveLength(1);
    expect(christmasBonusLines([line(voucher80, 10)], new Date("2026-12-31T23:00:00Z"))).toEqual([]);
  });
  test("nicht mit Rabattcodes kombinierbar", () => {
    expect(christmasBonusLines([line(voucher80, 10)], inPromo, "TESTCODE20")).toEqual([]);
  });
  test("Fortschrittstexte", () => {
    expect(christmasBonusProgressText(christmasBonusState([line(voucher80, 2)], inPromo))).toBe("Noch 1 Gutschein à mind. 60 € bis zum 15 € Bonusgutschein.");
    expect(christmasBonusProgressText(christmasBonusState([line(voucher80, 3)], inPromo))).toBe("Noch 2 Gutscheine bis 30 € Bonus.");
    expect(christmasBonusProgressText(christmasBonusState([line(voucher80, 5)], inPromo))).toBeNull();
    expect(christmasBonusProgressText(christmasBonusState([line(voucher80, 12)], inPromo))).toBeNull();
  });
});
