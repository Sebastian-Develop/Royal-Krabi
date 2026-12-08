import { expect, test } from 'bun:test';
import { christmasLegalRules as rules, CHRISTMAS_AGB_DRAFT_VERSION } from './christmas-legal-draft';
import { legalTextsFor, WEBSITE_LEGAL_VERSION, CURRENT_ORDER_LEGAL_VERSION, orderLegalReleaseError } from './legal-texts';

test('promotion runs 7 through 31 December 2026 Berlin time', () => {
  expect(rules.startsAt).toBe('2026-12-06T23:00:00.000Z');
  expect(rules.endsAt).toBe('2026-12-31T22:59:59.999Z');
});
test('each qualifying voucher minimum is 60 euros', () => { expect(rules.minimumVoucherCents).toBe(6000); });
test('value and massage vouchers can be mixed', () => {
  expect(rules.eligibleVoucherKinds).toEqual(['value', 'massage']);
  expect(rules.mixedVoucherKindsAllowed).toBe(true);
});
test('three vouchers give 15 euros bonus', () => { expect(rules.tiers.find(t => t.count === 3)?.bonusCents).toBe(1500); });
test('five vouchers give 30 euros bonus', () => { expect(rules.tiers.find(t => t.count === 5)?.bonusCents).toBe(3000); });
test('ten vouchers give 70 euros bonus', () => { expect(rules.tiers.find(t => t.count === 10)?.bonusCents).toBe(7000); });
test('highest tier only, no addition', () => {
  expect(rules.highestTierOnly).toBe(true);
  expect(rules.tiersAdditive).toBe(false);
});
test('separate bonus voucher with own number', () => {
  expect(rules.separateBonusVoucher).toBe(true);
  expect(rules.ownVoucherNumber).toBe(true);
});
test('no cash payout of bonus', () => { expect(rules.cashPayoutAllowed).toBe(false); });
test('bonus cannot buy further vouchers', () => { expect(rules.furtherVoucherPurchaseAllowed).toBe(false); });
test('no other discount combinations', () => { expect(rules.otherDiscountsCombinable).toBe(false); });
test('supplement stays unreleased and historical documents stay unchanged', () => {
  const released = legalTextsFor('2026-11-02-confirmed-review');
  const draft = legalTextsFor(CHRISTMAS_AGB_DRAFT_VERSION);
  expect(draft.released).toBe(false);
  expect(draft.agb.slice(0, -1)).toEqual(released.agb);
  expect(draft.agb.length).toBe(released.agb.length + 1);
  expect(draft.widerruf).toEqual(released.widerruf);
  expect(draft.datenschutz).toEqual(released.datenschutz);
  const current = legalTextsFor(WEBSITE_LEGAL_VERSION);
  expect(current.released).toBe(true);
  expect(current.agb).toEqual(draft.agb);
  expect(current.widerruf).toEqual(released.widerruf);
  expect(current.datenschutz).toEqual(released.datenschutz);
  expect(CURRENT_ORDER_LEGAL_VERSION).toBe('2026-12-08-christmas-confirmed');
  expect(WEBSITE_LEGAL_VERSION).toBe('2026-12-08-christmas-confirmed');
  expect(orderLegalReleaseError()).toBeNull();
});