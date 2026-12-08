# SumUp Hosted Checkout: Implementierungsplan

## Auftrag und Freigabegrenzen
Stand: 01.11.2026. Dies ist ausschließlich ein Plan: keine Implementierung, Bestellspeicherung, Checkout-Erstellung, Zahlung oder Veröffentlichung erfolgt jetzt. Die Coming-soon-Seite und ihre bisherigen öffentlichen Ausnahmen bleiben unverändert; Online-Verkauf bleibt deaktiviert.

Eine Zustimmung zu diesem Plan ist keine Freigabe für echte Zahlungen oder Veröffentlichung. Die Umsetzung benötigt einen separaten Auftrag nach Klärung der unten genannten Voraussetzungen. Test-Checkouts dürfen erst mit ausdrücklich bestätigtem Testkonto und eigener Testfreigabe entstehen.

## 1. Ausgangslage
- Die frühere Profilprüfung akzeptierte `SUMUP_API_KEY` (HTTP 200); Royal-Krabi-Profil und merchant_code wurden gefunden. Hosted Checkout ist für dieses Konto **noch nicht verifiziert**.
- Angebote, Warenkorb und Formular existieren intern. Das Formular validiert bisher nur im Browser; keine Bestellspeicherung oder echte Zahlungsbestätigung vorhanden.
- Nur Gutscheine und vorausbezahlte 5er-/10er-Karten, keine laufenden Abonnements, Kundenkonten oder Online-Terminbuchung. Hosted Checkout ersetzt nicht ohne Freigabe den bisherigen Payment-Link-Entwurf.
- Festpreise bleiben unverändert. DHL nur Deutschland, kostenfrei, ohne Mindestbestellwert; Abholung nach Absprache. Einlieferung in der Regel innerhalb von drei Werktagen nach Zahlungsprüfung, zusätzliche DHL-Laufzeit.

## 2. Geplanter Ablauf
1. Produkte, Mengen, Lieferart und Kundendaten erfassen.
2. Server prüft Angaben und berechnet die Übersicht aus dem aktuellen Angebot. Preisänderungen erfordern erneute Kundenbestätigung.
3. Gültige Bestellung mit eindeutiger Bestellnummer, Positionen und angezeigten Bedingungen dauerhaft speichern.
4. Manuelle Annahme und Zahlungsaufforderung nach noch zu bestätigender Vertragsregel steuern. Formularabsendung oder Zahlung allein sind keine automatische Annahme.
5. Zahlungsversuch mit eigener Referenz speichern, Checkout serverseitig erstellen, anschließend zu SumUp weiterleiten.
6. Rückkehr zeigt zunächst „Zahlungsstatus wird geprüft“. Nur unabhängig verifizierter SumUp-Status erlaubt „bezahlt“.
7. Ausgabe/Versand separat dokumentieren. Keine automatische Gutscheincode-Zustellung oder Erneuerung.

## 3. Bestellungen und Preisprüfung
- Eindeutige interne ID und datenbankseitig eindeutige Bestellnummer; sichtbares Nummernformat noch festlegen. Bestellnummer ist kein Zugangsschlüssel.
- Unveränderbare Positionen: Produkt-ID, Art, Massage, Dauer, Menge, Einzelpreis, freigegebener Rabatt und Endbetrag. Geld intern in ganzen Cent, EUR.
- Nur bekannte, freigegebene Festpreisprodukte; Browserpreise, unbekannte Produkte, negative/gebrochene Mengen und Wunschbeträge ohne vereinbartes Verfahren ablehnen. Vorhandene Grenze von 20 je Produkt übernehmen, keine neuen Mindestwerte.
- Lieferadresse nur bei Versand, Deutschland/kostenfreier Versand bleiben erhalten. Kontaktdaten und optionale Texte serverseitig validieren/begrenzen. Rechtstextversion und Zustimmungszeit speichern; keine Marketingeinwilligung erfinden.
- Wiederholungsschlüssel ordnet Doppelklicks derselben Bestellung zu, statt weitere Bestellungen zu erzeugen.

## 4. Zahlungsversuche und Doppelverarbeitung
- Jeder Versuch erhält eigene app-eindeutige `checkout_reference` (max. 64 Zeichen), Checkout-ID, Betrag, Währung, Umgebung und verifizierten Status.
- Nur ein aktiver Versuch je Bestellung. Wiederholter Klick nutzt vorhandenen gültigen Versuch; neue Referenz erst nach Klärung des alten. Bezahlte Bestellungen für weitere Zahlungen sperren.
- Bei Erstellungstimeout zuerst bei SumUp anhand der Referenz abgleichen, niemals blind neu erstellen. Unklare Ergebnisse sperren; Referenzen allein sind keine dokumentierte SumUp-Idempotenzgarantie.
- Bei `PAID` Checkout-ID, Referenz, Händler, Betrag und Währung abgleichen; Abweichungen manuell klären, nicht freigeben.
- Atomare Datenbanktransaktion, Sperren und eindeutige Schlüssel verhindern doppelte Verbuchung bei parallelen Aufrufen. Späte Ereignisse dürfen „bezahlt“ nicht zurücksetzen.
- Eine trotzdem auftretende Doppelzahlung separat markieren und manuell bearbeiten; keine doppelte Ausgabe oder automatische Erstattung.

## 5. Getrennte Status
| Bereich | Vorgesehene Zustände |
|---|---|
| Bestellung | eingegangen, in Prüfung, manuell angenommen, abgelehnt, storniert |
| Zahlung je Versuch | angelegt, Erstellung unklar, ausstehend, bezahlt, fehlgeschlagen, abgelaufen, Klärung erforderlich |
| Ausgabe/Versand | nicht freigegeben, vorbereitbar, abholbereit, abgeholt, an DHL übergeben |

SumUp: `PENDING`, `PAID`, `FAILED`, `EXPIRED`. Browser-Abbruch kann weiterhin „ausstehend“ sein. Erstattungen separat nachvollziehen; Ablauf noch festlegen. Ausgabe nur nach passender manueller Annahme und verifiziertem vollständigem Zahlungseingang.

## 6. Sichere Zugriffe und Betrieb
- Secret nur serverseitig; niemals Browser, Repository oder Protokolle. Keine Kartendaten speichern.
- Gastbestellung: starker, zeitlich begrenzter Bestellzugang mit gehasht gespeichertem Token; minimale eigene Statusinformationen, keine fremden Daten per Nummer/E-Mail abrufbar.
- Tabellen nicht öffentlich lesbar/schreibbar. Mitarbeiterzugriff mit geprüfter Berechtigung, niemals per ungeschütztem Link oder selbst behaupteter Rolle. Verwaltungszugang separat klären, keine Kundenkonten.
- Anonyme Aktionen prüfen Zugang, Eingaben und Verkaufsfreigabe serverseitig und begrenzen Missbrauch; keine personenbezogenen Daten in Logs.
- Feste Rückleitungsadressen, keine beliebigen Kundenziele; Hosted-URL auf offiziell bestätigte SumUp-Adresse prüfen.
- Vor Live-Start Lösch-/Aufbewahrungsfristen, Datenschutz, Fehlerüberwachung, Sicherung/Wiederherstellung und Zahlungsabstimmung festlegen.

## 7. Technische Details für spätere Umsetzung
- TanStack-Serverfunktionen und serverseitiges `fetch`; Bestellungen, Positionen, Zahlungsversuche und Protokoll dauerhaft in Lovable Cloud, mit expliziten Grants/RLS und atomaren Übergängen. Jetzt keine Migrationen.
- `POST https://api.sumup.com/v0.1/checkouts`: serverberechneter `amount` in EUR-Haupteinheiten, `currency`, `merchant_code`, `checkout_reference`, `hosted_checkout: { enabled: true }`. ID und `hosted_checkout_url` vor Weiterleitung speichern.
- `redirect_url` verlinkt die SumUp-Erfolgsseite zurück; `return_url` empfängt serverseitige Statusbenachrichtigungen. Automatischen Rücksprung bei Abbruch nicht unterstellen. Hosted-Sessions sind laut Dokumentation 30 Minuten verfügbar; Status/Ablauf über API prüfen.
- Benachrichtigung unter `/api/public/sumup-webhook` ist nur ein Hinweis: Typ/ID validieren, nur bekannte Versuche verarbeiten, Zustand unabhängig mit eigenem Secret per `GET /v0.1/checkouts/{checkout_id}` abrufen und vollständig zuordnen.
- Offizielle Webhook-Unterlagen dokumentieren keine Signaturprüfung. Niemals allein dem eingehenden Status vertrauen; nur die eigene API-Abfrage erlaubt Zahlungsverbuchung.
- Verifikation/Verarbeitung dauerhaft sichern und zeitnah leer mit 2xx quittieren. Bei vorübergehendem API-/Speicherfehler keine falsche Erfolgsquittung; Wiederholungen nutzen (dokumentiert: 1, 5, 20 Minuten, 2 Stunden). Keine ungesicherten Hintergrundaufgaben nach Antwort.
- Zusätzlich regelmäßig offene/unklare Versuche abgesichert nachprüfen, auch ohne Browserrückkehr oder Webhook. Geplanten Abgleich-Aufrufer authentifizieren.
- Öffentliche exakte Seitensperre bleibt bestehen. Neue Zahlungsseiten/Endpunkte brauchen später eigene Freigabe und serverseitige Verkaufssperren; `/api/public/` allein ist keine Sicherheit. Tests intern mit bestätigter Testumgebung.

## 8. Testplan – erst nach separater Testfreigabe
SumUp stellt Testhändlerkonten und Testkarten bereit; Einrichtung für uns noch bestätigen. Vorhandenen Schlüssel nicht als Testschlüssel annehmen. Getrennte Testzugangsdaten verwenden.

- **Erfolg:** Warenkorb → gespeicherte Bestellung → Hosted Checkout → dokumentierte Testkarte/3DS → Rückkehr → API-verifiziert bezahlt.
- **Abbruch:** Zahlungsseite verlassen; Bestellung bleibt gespeichert, keine Zahlungs-/Ausgabebestätigung. Ausstehenden Status und späteren Ablauf prüfen.
- **Fehler:** dokumentierte fehlgeschlagene Testzahlung, falscher Schlüssel, fehlende Freigabe, Netzwerk-/Erstellungstimeout und ausbleibende Rückleitung.
- **Manipulation:** falsche Preise/Mengen/Produkte, fremde Bestellzugänge, gefälschte Benachrichtigungen; keine unberechtigte Zahlungsgutschrift.
- **Wiederholung:** Doppelklick, doppelte/verzögerte Ereignisse, parallele Prüfung, erneuter Versuch, bezahlte Bestellung/Doppelzahlung; genau eine Verbuchung/Ausgabe.
- Konkrete Rabattwerte erst nach Freigabe testen. Bestätigte DHL-Regeln, bestehende Mengengrenze und gesperrten öffentlichen Verkauf absichern.

## 9. Offene Entscheidungen und fehlende Angaben
1. **SumUp:** Hosted-Checkout-/Online-Payments-Freigabe, API-Berechtigungen und Zahlungsmethoden für unser Konto bestätigen; merchant_code serverseitig zuordnen. Bestätigtes Testkonto und eigene Testzugangsdaten fehlen.
2. **Vertrag:** Manuelle Annahme bleibt Pflicht. Zahlung vor oder nach Annahme, Kommunikation, Rückzahlung bei Ablehnung nach Zahlung und Annahme auf dauerhaftem Medium sind offen. Keine Variante eigenmächtig auswählen.
3. **Rabatt:** Bestätigt: 20 % auf Angebote ab 60 Minuten einschließlich entsprechender Gutscheine/Abos, 07.–21.11.2026 einschließlich; bei Abos je Massage. Offen: Basis bei bereits reduzierten Abos, Rundung, maßgeblicher Zeitpunkt bei späterer Zahlung/Annahme, Kombination mit anderen Aktionen/Treuepass. AGB-Abschnitt 7 schließt Kombinationen grundsätzlich aus: ausdrückliche Klärung erforderlich. Flyer sagt weiterhin „14 Tage“; digitales Datum bleibt maßgeblich, keine automatische Flyeränderung.
4. **Gutscheine/Karten:** Gültigkeit, Übertragbarkeit und Nutzungsbedingungen rechtsverbindlich klären. Wunschbetrag ist ein frei wählbarer Wertgutschein für jede Massage: Differenz zuzahlen oder Restguthaben behalten. Gewünschte Frist: 24 Monate ab verifiziertem Zahlungseingang, weiterhin rechtlich zu prüfen; keine ersatzlose Verfallsklausel. Kein Eröffnungsrabatt und kein ROYALKRABI20 auf Wunschbeträge ohne feste Massagedauer. Andere Gutschein-/Kartenfristen bleiben offen.
5. **Rechtliches:** AGB, Datenschutz, Widerruf, Pflichtinformationen und Bestellbutton auf tatsächlichen Online-Verkauf abstimmen/freigeben; aktuelle Texte verneinen Online-Verkauf. Erforderlichkeit einer elektronischen Widerrufsfunktion prüfen. Keine rechtliche Vollständigkeit zusagen.
6. **Betrieb:** Berechtigte Mitarbeiter, Nummernformat, Abstimmung, Ablehnung/Erstattung, Bestell-/Annahme-E-Mails und Aufbewahrungsfristen festlegen. Keine automatische Tracking-/Versandmail versprechen; Einlieferungsbeleg auf Anfrage.

## Ergänzung: Wertgutschein und SumUp-Einlösung (01.11.2026)
- **Kontoprüfung:** Erneute lesende Profilabfrage am 01.11.2026: HTTP 200, Royal-Krabi-Geschäftsname bestätigt, merchant_code vorhanden. Keine explizite Gutscheinprodukt-/Einlösekonfiguration im Profil; dies bestätigt keine Gift-Card-Berechtigung.
- **Offiziell allgemein dokumentiert:** SumUp Gift Cards erzeugt eindeutige Codes. SumUp beschreibt Guthabenprüfung und Einlösung im Kassensystem, Teilbeträge mit verbleibendem Guthaben und Restzahlung mit anderer Zahlungsart. Das separate POS-Pro-Gutscheinmodul dokumentiert dagegen Verkäufe/Nutzung, erzeugt selbst keine Karten. Das konkrete Royal-Krabi-Produkt bleibt ungeklärt.
- **Nicht nachgewiesen:** Öffentlich nutzbare Schnittstelle für Codeprüfung, Guthaben, Reservierung/Abbuchung, Teilnutzung, Rückabwicklung oder atomare gleichzeitige Einlösung für unser Konto. Online-Verkauf über SumUp ist kein Beleg für Einlösung auf einer externen Website. Gemeinsame Studio-/Website-Einlösung und zuverlässige Guthabensynchronisierung sind nicht technisch bestätigt. Checkout API ist kein belegtes Gutscheinverwaltungssystem.
- **Freigabevoraussetzungen:** Name des aktivierten SumUp-Gutscheinprodukts und verwendeten Kassensystems sowie konfigurierte Verkaufs-/Einlösekanäle bestätigen. SumUp muss dokumentierte Schnittstelle, Kontoberechtigung und Ablauf für Prüfung, Reservierung, Abbuchung, Wiederholung, Parallelzugriff und Rückerstattung nennen. Keine Codes oder persönlichen Gutscheindaten zur Prüfung anfordern. Bis dahin Online-Einlösung ungeklärt und nicht implementierbar mit nachgewiesener Schnittstelle; kein aktives Eingabefeld.
- **Betreiberbestätigung:** Alle Gutschein- und Aboangebote sind online und im Studio gleich. Im Studio wird das SumUp Kassensystem-Starter-Kit mit zwei Touchscreen-Bildschirmen und Bondrucker verwendet. Die Hardwarebezeichnung weist weder das aktivierte Gutscheinmodul noch eine externe Einlöseschnittstelle nach; Produkt-/Kanalbestätigung und API-Berechtigung bleiben offen, Angebotsgleichheit ist bestätigt.
- **Künftiger Ablauf:** „Rabattcode eingeben“ getrennt von „Geschenkgutschein einlösen“. Erst zulässigen Rabatt berechnen, dann Guthaben anrechnen und nur Restbetrag per SumUp zahlen; vollständige Deckung ohne Kartenzahlung. Eingabe allein bucht nichts endgültig ab. Abbruch, Zahlungsfehler, Wiederholungen, Rückerstattungen und parallele Einlösung transaktionssicher mit SumUp berücksichtigen. Keine unabhängige zweite Guthabenliste.
- **Intern bestätigter Produkttext:** „Wertgutschein über einen frei wählbaren Betrag, einlösbar für jede Massage. Bei einem höheren Massagepreis zahlen Sie die Differenz zu; bei einem geringeren Massagepreis bleibt das Restguthaben erhalten.“ Öffentliche konkrete Gültigkeitsfrist erst nach rechtlicher Freigabe; bisheriger neutraler Fristenhinweis bleibt erhalten.
- **Prüfgrenzen:** Keine echten Gutscheine erzeugt, geprüft oder eingelöst; keine Guthabenabbuchung, Zahlung, Nachricht oder Veröffentlichung.

## 10. Einrichtungsschritte
1. Vertrags-, Rabatt- und Verkaufsbedingungen entscheiden/freigeben.
2. SumUp-Freigabe und Testkonto bestätigen; Testgeheimnisse sicher hinterlegen.
3. Umsetzung separat beauftragen: geschützte Bestellspeicherung, Mitarbeiterzugriff und verifizierter Zahlungsablauf.
4. Feste Test-Rückleitungs-/Benachrichtigungsadressen konfigurieren; Test-Checkouts separat freigeben und Szenarien prüfen.
5. Rechtstexte, Kommunikation, Datenschutz und Betriebsabläufe prüfen; Testergebnisse vorlegen.
6. Erst nach ausdrücklicher Verkaufs-/Veröffentlichungsfreigabe Live-Umgebung und notwendige öffentliche Pfade öffnen. Coming-soon nicht nebenbei ersetzen.

## Offizielle Quellen
- [SumUp Gift Cards – Überblick](https://help.sumup.com/en-GB/articles/UoNTmE0AF17x3KorKk6bW)
- [SumUp Gift Cards einrichten](https://help.sumup.com/en-GB/articles/3NLgdEJTRsRmo3GuPUuxMr)
- [Gutscheine verkaufen und einlösen](https://help.sumup.com/en-GB/articles/2as76oK6K4cJeYTXAww2eQ-sell-gift-cards)
- [POS Pro: Gutscheinverkauf und Nutzung](https://help.sumup.com/en-GB/pos/articles/75000118272-gift-cards-sales-and-usage)
- [Hosted Checkout](https://developer.sumup.com/online-payments/checkouts/hosted-checkout/)
- [Checkout API](https://developer.sumup.com/api/checkouts) / [Schema](https://developer.sumup.com/api/schemas/Checkout/)
- [Webhooks](https://developer.sumup.com/online-payments/webhooks/)
- [Testkonten/Testkarten](https://developer.sumup.com/online-payments/testing/)

Die Dokumentation bestätigt nicht die Freigabe unseres konkreten Kontos.
