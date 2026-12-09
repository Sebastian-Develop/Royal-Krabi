/**
 * Saisonaler Weihnachtslook der Startseite.
 *
 * AUSSCHALTEN: SEASONAL_ENABLED auf false setzen – dann erscheint exakt das bisherige Design.
 * Automatisch aus: nach seasonalEndsAt (31.01.2027, 23:59 Uhr Europe/Berlin).
 * KOMPLETT ENTFERNEN: Ordner src/components/seasonal/ und diese Datei löschen, den
 * @import "./components/seasonal/seasonal.css" in src/styles.css sowie die Verwendungen
 * von SeasonalHero*, SeasonalSnow, SeasonalHeaderSanta, useSeasonalActive und
 * der Klasse "theme-christmas" (src/routes/__root.tsx, src/routes/index.tsx, src/components/site.tsx) entfernen.
 * Aktionsbanner, Countdown und Bonus folgen weiterhin src/lib/christmas-promotion.ts (bis 31.12.2026).
 */
export const SEASONAL_ENABLED = true;

/** 07.12.2026 00:00 und 31.01.2027 23:59:59 Uhr Europe/Berlin (Winterzeit, UTC+1). */
export const seasonalStartsAt = "2026-12-06T23:00:00.000Z";
export const seasonalEndsAt = "2027-01-31T22:59:59.999Z";

export const seasonalHeadline = "Zeit für Wärme und Ruhe";

export function isSeasonalActiveAt(now: Date, enabled: boolean = SEASONAL_ENABLED): boolean {
  if (!enabled) return false;
  const t = now.getTime();
  return t >= Date.parse(seasonalStartsAt) && t <= Date.parse(seasonalEndsAt);
}
