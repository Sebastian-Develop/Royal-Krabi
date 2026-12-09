import { legalTextsFor, WEBSITE_LEGAL_VERSION } from './legal-texts';

/** Website-only service removal; stored order versions and PDFs stay immutable. */
export function websitePrivacySections() {
  return [...(legalTextsFor(WEBSITE_LEGAL_VERSION).datenschutz ?? []).map(section => ({
    ...section,
    paragraphs: section.paragraphs
      .filter(text => !text.startsWith('Live-Chat ('))
      .map(text => text.startsWith('Die Website speichert Ihre Auswahl in den Datenschutzeinstellungen')
        ? 'Die Website lädt keine optionalen Live-Chat-Dienste. Die bisherige Speicherung einer Chat-Einwilligung entfällt.'
        : text),
  })), ...websitePrivacyAdditions];
}

/** Website-only additions (09.12.2026): payment reminder and email advertising. */
export const websitePrivacyAdditions = [
  { title: 'Zahlungserinnerung', paragraphs: [
    'Wenn eine Bestellung angelegt, aber nicht bezahlt wurde (Zahlung fehlgeschlagen oder abgebrochen), senden wir nach etwa 24 Stunden einmalig eine Erinnerung an die bei der Bestellung angegebene E-Mail-Adresse. Sie enthält die Bestellübersicht und einen Link zum Abschließen der Zahlung, aber keine Werbung.',
    'Dafür verarbeiten wir Name, E-Mail-Adresse und Bestelldaten zur Vertragsabwicklung (Art. 6 Abs. 1 lit. b DSGVO). Ist die Bestellung inzwischen bezahlt, wird keine Erinnerung gesendet.',
  ] },
  { title: 'E-Mail-Werbung', paragraphs: [
    'Angebote und Neuigkeiten per E-Mail senden wir nur, wenn Sie im Bestellformular freiwillig eingewilligt und Ihre Anmeldung über den Link in unserer Bestätigungs-E-Mail bestätigt haben (Double-Opt-in, Art. 6 Abs. 1 lit. a DSGVO). Wir speichern dazu Ihre E-Mail-Adresse, Ihre Auswahl, den Zeitpunkt, den Wortlaut der Einwilligung sowie den Zeitpunkt der Bestätigung.',
    'Sie können Ihre Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen, über den Abmeldelink in jeder Werbe-E-Mail oder per E-Mail an kontakt@royalkrabi-thaimassage.de. Die Abmeldung hat keinen Einfluss auf Ihre Bestellungen.',
  ] },
];
