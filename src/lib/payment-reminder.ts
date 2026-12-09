import { contact } from "./contact";
import { formatCents as eur } from "./money";
import { brandEmailHtml, emailBlocks } from "./application-email";

/** Statuses that count as "Zahlung nicht abgeschlossen" or "Zahlung fehlgeschlagen". */
export const REMINDER_STATUSES = ["awaiting_payment", "payment_failed", "payment_setup_failed"] as const;
export const REMINDER_MIN_AGE_MS = 24 * 60 * 60 * 1000;
export const REMINDER_MAX_AGE_MS = 48 * 60 * 60 * 1000;
/** A claim older than this is treated as abandoned (crashed run) and may be retried. */
export const REMINDER_CLAIM_TTL_MS = 10 * 60 * 1000;
export const paymentReminderSubject = "Deine Zahlung bei Royal Krabi ist noch offen";
export const paymentReminderFrom = `${contact.name} <${contact.email}>`;
export const PAYMENT_REMINDER_KIND = "payment_reminder";

export type ReminderOrder = { status: string; created_at: string; email: string; reminder_sent_at: string | null; is_test: boolean };

export const isValidReminderEmail = (email: string) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[A-Za-z]{2,}$/.test(email.trim()) && email.length <= 254;

/** Shared eligibility rule; manual operator sends ignore age and earlier reminders. */
export function reminderBlockReason(order: ReminderOrder, now: Date, manual = false): string | null {
  if (order.is_test) return "Testkäufe erhalten keine Erinnerung.";
  if (!(REMINDER_STATUSES as readonly string[]).includes(order.status)) return "Die Bestellung ist nicht mehr unbezahlt.";
  if (!isValidReminderEmail(order.email)) return "Keine gültige E-Mail-Adresse.";
  if (manual) return null;
  if (order.reminder_sent_at) return "Die Erinnerung wurde bereits gesendet.";
  const age = now.getTime() - Date.parse(order.created_at);
  if (age < REMINDER_MIN_AGE_MS || age > REMINDER_MAX_AGE_MS) return "Außerhalb des Erinnerungszeitraums.";
  return null;
}

export const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? "";

export type ReminderLine = { name: string; quantity: number; subtotalCents: number };
export function paymentReminderEmail(input: { fullName: string; lines: ReminderLine[]; totalCents: number; payUrl: string }): { subject: string; html: string; text: string } {
  const esc = emailBlocks.esc;
  const name = firstName(input.fullName);
  const greeting = name ? `Hallo ${esc(name)},` : "Hallo,";
  const rows = input.lines.map(l => `<tr><td style="padding:6px 4px;border-bottom:1px solid #B98A2F;${emailBlocks.whiteText}">${emailBlocks.protectText(`${esc(l.name)}`)}</td><td align="right" style="padding:6px 4px;border-bottom:1px solid #B98A2F;white-space:nowrap;${emailBlocks.whiteText};${emailBlocks.num}">${emailBlocks.protectText(String(l.quantity))}</td><td align="right" style="padding:6px 4px;border-bottom:1px solid #B98A2F;white-space:nowrap;${emailBlocks.whiteText};${emailBlocks.num}">${emailBlocks.protectText(eur(l.subtotalCents))}</td></tr>`).join("");
  const head = ["Leistung", "Anzahl", "Preis"].map((h, i) => `<th align="${i ? "right" : "left"}" style="padding:6px 4px;border-bottom:1px solid #B98A2F;${emailBlocks.whiteText}">${h}</th>`).join("");
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 10px;font-family:Arial,sans-serif;font-size:14px"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`
    + emailBlocks.p(`<b>Gesamt: ${eur(input.totalCents)}</b>`);
  const button = /* payUrl is the order status page with "Zahlung erneut starten" */ `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:8px auto 22px"><tr><td align="center" bgcolor="#F1C66B" style="border-radius:4px;background:#F1C66B"><a href="${esc(input.payUrl)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;color:#4A210F;-webkit-text-fill-color:#4A210F;text-decoration:none;border-radius:4px">Zahlung jetzt abschließen</a></td></tr></table>`;
  const legal = `<p style="margin:10px 0 0;font-size:13px;text-align:center;${emailBlocks.whiteText}">${emailBlocks.protectText(`<a href="https://royalkrabi-thaimassage.de/impressum" style="${emailBlocks.whiteText}">Impressum</a> · <a href="https://royalkrabi-thaimassage.de/datenschutz" style="${emailBlocks.whiteText}">Datenschutz</a>`)}</p>`;
  const main = [
    emailBlocks.h1("Deine Zahlung ist noch offen"),
    emailBlocks.p(`${greeting} wir haben gesehen, dass die Zahlung für deine Bestellung noch nicht abgeschlossen ist. Falls du sie noch abschließen möchtest, kannst du das ganz in Ruhe hier tun.`),
    table,
    button,
    emailBlocks.p(`Probleme bei der Zahlung? Ruf uns an: ${esc(contact.phone)} oder schreib uns: ${esc(contact.email)}`),
    emailBlocks.p("Öffnungszeiten: Dienstag bis Samstag 10:00–20:00 Uhr, Sonntag und Montag geschlossen."),
    emailBlocks.p(`Herzliche Grüße<br>${esc(contact.name)}`),
    legal,
  ].join("");
  const text = [
    `${name ? `Hallo ${name},` : "Hallo,"}`, "",
    "die Zahlung für deine Bestellung ist noch nicht abgeschlossen. Falls du sie noch abschließen möchtest:", "",
    ...input.lines.map(l => `${l.quantity} × ${l.name} – ${eur(l.subtotalCents)}`), `Gesamt: ${eur(input.totalCents)}`, "",
    `Zahlung jetzt abschließen: ${input.payUrl}`, "",
    `Probleme bei der Zahlung? Ruf uns an: ${contact.phone} oder schreib uns: ${contact.email}`,
    "Öffnungszeiten: Dienstag bis Samstag 10:00–20:00 Uhr, Sonntag und Montag geschlossen.", "",
    contact.name, "Impressum: https://royalkrabi-thaimassage.de/impressum", "Datenschutz: https://royalkrabi-thaimassage.de/datenschutz",
  ].join("\n");
  return { subject: paymentReminderSubject, html: brandEmailHtml({ title: paymentReminderSubject, main }), text };
}
