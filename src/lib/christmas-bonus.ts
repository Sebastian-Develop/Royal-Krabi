import { christmasPromotion, isChristmasPromotionActiveAt } from "./christmas-promotion";
import { shopProducts } from "./shop";
import { isValueVoucher } from "./value-voucher";
import type { OrderLine } from "./shop-checkout";

/** Single source of truth for the automatic Christmas bonus (no code needed). */
export const CHRISTMAS_BONUS_MIN_UNIT_CENTS = 6000;
export const CHRISTMAS_BONUS_KIND = "bonus";
export const christmasBonusProductId = (bonusEuro: number) => `weihnachts-bonus-${bonusEuro}`;
export const christmasBonusName = (bonusEuro: number) => `Weihnachts-Bonusgutschein ${bonusEuro} €`;

type CountableLine = { productId: string; kind: string; quantity: number; unitPriceCents: number };
export type ChristmasBonusTier = (typeof christmasPromotion.tiers)[number];
export type ChristmasBonusState = {
  active: boolean;
  qualifyingCount: number;
  tier: ChristmasBonusTier | null;
  next: { tier: ChristmasBonusTier; missing: number } | null;
};

/** Counts only fixed-price massage vouchers ≥ 60 € per piece; quantities count individually. */
export function countQualifyingVouchers(lines: CountableLine[]): number {
  return lines.reduce((sum, line) => {
    if (line.kind !== "voucher" || line.unitPriceCents < CHRISTMAS_BONUS_MIN_UNIT_CENTS) return sum;
    const product = shopProducts.find(p => p.id === line.productId);
    if (!product || product.kind !== "voucher" || isValueVoucher(product)) return sum;
    return sum + line.quantity;
  }, 0);
}

export function christmasBonusState(lines: CountableLine[], now: Date, discountCode = ""): ChristmasBonusState {
  const active = isChristmasPromotionActiveAt(now) && !discountCode.trim();
  const qualifyingCount = active ? countQualifyingVouchers(lines) : 0;
  if (!active) return { active: false, qualifyingCount: 0, tier: null, next: null };
  const tiers = [...christmasPromotion.tiers].sort((a, b) => a.count - b.count);
  const tier = tiers.filter(t => qualifyingCount >= t.count).at(-1) ?? null;
  const nextTier = tiers.find(t => qualifyingCount < t.count);
  return { active, qualifyingCount, tier, next: nextTier ? { tier: nextTier, missing: nextTier.count - qualifyingCount } : null };
}

/** Additional 0 € order line; never changes the total, never counts towards tiers. */
export function christmasBonusLines(lines: CountableLine[], now: Date, discountCode = ""): OrderLine[] {
  const { tier } = christmasBonusState(lines, now, discountCode);
  if (!tier) return [];
  return [{ productId: christmasBonusProductId(tier.bonus), name: christmasBonusName(tier.bonus), kind: CHRISTMAS_BONUS_KIND, quantity: 1, unitPriceCents: 0, subtotalCents: 0 }];
}

const vouchersWord = (n: number) => n === 1 ? "Gutschein" : "Gutscheine";
export function christmasBonusProgressText(state: ChristmasBonusState): string | null {
  if (!state.active || !state.next) return null;
  if (!state.tier) return `Noch ${state.next.missing} ${vouchersWord(state.next.missing)} à mind. 60 € bis zum ${state.next.tier.bonus} € Bonusgutschein.`;
  return state.next.missing <= 2 ? `Noch ${state.next.missing} ${vouchersWord(state.next.missing)} bis ${state.next.tier.bonus} € Bonus.` : null;
}
