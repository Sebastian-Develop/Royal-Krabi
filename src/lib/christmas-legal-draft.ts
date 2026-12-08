import { christmasPromotion } from './christmas-promotion';

/** Customer terms from the operator's internal information; not a released contract version. */
export const christmasLegalRules = {
  startsAt: christmasPromotion.startsAt,
  endsAt: christmasPromotion.endsAt,
  minimumVoucherCents: 6000,
  eligibleVoucherKinds: ['value', 'massage'],
  mixedVoucherKindsAllowed: true,
  highestTierOnly: true,
  tiersAdditive: false,
  separateBonusVoucher: true,
  ownVoucherNumber: true,
  cashPayoutAllowed: false,
  furtherVoucherPurchaseAllowed: false,
  otherDiscountsCombinable: false,
  tiers: christmasPromotion.tiers.map(tier => ({ count: tier.count, bonusCents: tier.bonus * 100 })),
} as const;

export const CHRISTMAS_AGB_DRAFT_VERSION = '2026-12-08-christmas-draft';
export const CHRISTMAS_AGB_VERSION = '2026-12-08-christmas-confirmed';
export const christmasAgbNotice = 'Fassung vom 08.12.2026 – ergänzt um die Weihnachts-Gutscheinaktion 2026.';
export const christmasAgbDraftNotice = 'Entwurf der AGB-Ergänzung vom 08.12.2026 zur Weihnachts-Gutscheinaktion – noch nicht freigegeben. Die bisherige freigegebene Fassung bleibt für Bestellungen und Bestelldokumente maßgeblich.';

export const christmasAgbSupplement = {
  title: '15. Weihnachts-Gutscheinaktion 2026',
  paragraphs: [
    'Die Weihnachts-Gutscheinaktion gilt vom 07.12.2026 bis einschließlich 31.12.2026. Sie gilt für Wertgutscheine und Massagegutscheine; beide Gutscheinarten können innerhalb eines Kaufs miteinander kombiniert werden.',
    'Jeder einzelne für die Bonusstufe berücksichtigte gekaufte Gutschein muss mindestens 60,00 € wert sein. Ein entsprechend hoher Gesamtbetrag allein genügt nicht.',
    ...christmasLegalRules.tiers.map(tier => `Beim Kauf von mindestens ${tier.count} qualifizierenden Gutscheinen beträgt der zusätzliche Bonusgutschein ${(tier.bonusCents / 100).toFixed(2).replace('.', ',')} €.`),
    'Pro Kauf gilt ausschließlich die höchste erreichte Bonusstufe. Bonusstufen werden nicht addiert.',
    'Der Bonusgutschein wird zusätzlich zu den gekauften Gutscheinen separat ausgegeben und erhält eine eigene Gutscheinnummer.',
    'Der Bonusgutschein kann nicht bar ausgezahlt und nicht zum Kauf weiterer Gutscheine verwendet werden.',
    'Die Aktion ist nicht mit anderen Rabattaktionen kombinierbar. Zwingende gesetzliche Rechte bleiben unberührt.',
  ],
};