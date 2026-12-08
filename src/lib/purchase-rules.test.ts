import { expect, test } from 'bun:test';
import { canAcceptPurchase, canPartiallyRedeemMassageVoucher, confirmedPurchaseRules, priceIncreaseAppliesTo } from './purchase-rules';
import { legalTextsFor, WEBSITE_LEGAL_VERSION, CURRENT_ORDER_LEGAL_VERSION } from './legal-texts';

test('contract requires verified full payment AND subsequent acceptance, receipt alone is insufficient', () => {
  expect(canAcceptPurchase(false, true)).toBe(false);
  expect(canAcceptPurchase(true, false)).toBe(false);
  expect(canAcceptPurchase(true, true)).toBe(true);
  expect(confirmedPurchaseRules.contract.receiptIsAcceptance).toBe(false);
  expect(confirmedPurchaseRules.contract.prePaymentCommunication).toBe(false);
  expect(confirmedPurchaseRules.contract.acceptanceChannel).toBe('payment_confirmation_email');
});
test('60, 90 and 120 minute vouchers allow partial use retaining unused minutes', () => {
  expect([30,60,90,120].map(canPartiallyRedeemMassageVoucher)).toEqual([false,true,true,true]);
  expect(confirmedPurchaseRules.massageVoucher.balanceBasis).toBe('unused_minutes');
});
test('massage type change keeps equal price unchanged, higher difference payable, lower balance retained', () => {
  expect(confirmedPurchaseRules.massageVoucher.otherMassageAllowed).toBe(true);
  expect(confirmedPurchaseRules.massageVoucher.equalPriceSurcharge).toBe(0);
  expect(confirmedPurchaseRules.massageVoucher.higherPriceDifferencePayable).toBe(true);
  expect(confirmedPurchaseRules.massageVoucher.lowerPriceBalanceRetained).toBe(true);
});
test('price increases apply to fixed vouchers, partial balances and both passes, not value vouchers', () => {
  expect(['fixed_massage_voucher','partial_massage_voucher_balance','five_royalpass','ten_royalpass','value_voucher'].map(priceIncreaseAppliesTo)).toEqual([true,true,true,true,false]);
  expect(confirmedPurchaseRules.priceIncrease.currentPriceDifferencePayable).toBe(true);
});
test('superseded draft remains distinct and released Christmas version drives checkout', () => {
  expect(legalTextsFor('2026-11-02-review').version).toBe('2026-11-02-review');
  expect(WEBSITE_LEGAL_VERSION).toBe('2026-12-08-christmas-confirmed');
  expect(legalTextsFor(WEBSITE_LEGAL_VERSION).released).toBe(true);
  expect(CURRENT_ORDER_LEGAL_VERSION).toBe('2026-12-08-christmas-confirmed');
});
