export const christmasPromotion = {
  title: "Weihnachts-Gutschein-Special",
  badge: "Exklusive Dezember-Aktion",
  banner: "🎁 Weihnachts-Gutschein-Special: Bis zu 70 € Bonusgutschein · 07.–31.12.2026",
  bannerShort: "🎁 Weihnachts-Gutschein-Special: bis zu 70 € Bonus",
  bannerCta: "Jetzt Gutscheine sichern",
  heroText: "Verschenke Entspannung zu Weihnachten. Wo thailändische Tradition auf königliche Ruhe trifft.",
  period: "07.12. – 31.12.2026",
  seoTitle: "Thaimassage-Gutscheine zu Weihnachten | Royal Krabi Serenity Thaimassage",
  seoDescription: "Weihnachts-Gutschein-Special bei Royal Krabi: Bei 3, 5 oder 10 Gutscheinen gibt es bis zu 70 € Bonus. Aktion vom 07. bis 31.12.2026.",
  startsAt: "2026-12-06T23:00:00.000Z",
  endsAt: "2026-12-31T22:59:59.999Z",
  tiers: [
    { count: 3, bonus: 15, exampleVoucherValue: 80, exampleTotal: 240 },
    { count: 5, bonus: 30, exampleVoucherValue: 100, exampleTotal: 500 },
    { count: 10, bonus: 70, exampleVoucherValue: 120, exampleTotal: 1200 },
  ],
  rules: [
    "Jeder gekaufte Gutschein muss mindestens 60 € wert sein.",
    "Der Bonusgutschein wird zusätzlich ausgestellt.",
    "Pro Einkauf gilt nur eine Bonusstufe.",
    "Nicht mit anderen Rabattaktionen kombinierbar.",
    "Der Bonus wird automatisch bei der Bestellung hinzugefügt.",
  ],
} as const;

/** Europe/Berlin is UTC+1 throughout the December 2026 promotion. */
export function isChristmasPromotionActiveAt(now: Date): boolean {
  const time = now.getTime();
  return time >= Date.parse(christmasPromotion.startsAt) && time <= Date.parse(christmasPromotion.endsAt);
}
