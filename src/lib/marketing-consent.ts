import { contact } from "./contact";
import { brandEmailHtml, emailBlocks } from "./application-email";

/** Exact checkbox wording; stored verbatim with every consent record. */
export const marketingConsentText = "Ja, ich möchte Angebote und Neuigkeiten per E-Mail erhalten. Abmeldung jederzeit möglich.";
export const marketingConfirmSubject = "Bitte bestätige deine Anmeldung – Royal Krabi";
export const SITE_URL = "https://royalkrabi-thaimassage.de";
export const marketingConfirmUrl = (token: string) => `${SITE_URL}/newsletter/bestaetigen?token=${token}`;
export const marketingUnsubscribeUrl = (token: string) => `${SITE_URL}/newsletter/abmelden?token=${token}`;

/** Double-opt-in confirmation: no advertising content, only the confirmation request. */
export function marketingConfirmEmail(token: string): { subject: string; html: string; text: string } {
  const esc = emailBlocks.esc;
  const url = marketingConfirmUrl(token);
  const button = `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:8px auto 22px"><tr><td align="center" bgcolor="#F1C66B" style="border-radius:4px;background:#F1C66B"><a href="${esc(url)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;color:#4A210F;-webkit-text-fill-color:#4A210F;text-decoration:none;border-radius:4px">Anmeldung bestätigen</a></td></tr></table>`;
  const main = [
    emailBlocks.h1("Bitte bestätige deine Anmeldung"),
    emailBlocks.p("Hallo, du hast bei deiner Bestellung angegeben, dass du Angebote und Neuigkeiten von uns per E-Mail erhalten möchtest. Deine Einwilligung gilt erst, wenn du sie über den folgenden Button bestätigst."),
    button,
    emailBlocks.p("Wenn du dich nicht angemeldet hast, ignoriere diese E-Mail einfach – du erhältst dann keine Werbung von uns. Du kannst dich jederzeit wieder abmelden."),
    emailBlocks.p(`Fragen? ${esc(contact.phone)} · ${esc(contact.email)}`),
    emailBlocks.p(`Herzliche Grüße<br>${esc(contact.name)}`),
  ].join("");
  const text = [
    "Hallo,", "", "du hast bei deiner Bestellung angegeben, dass du Angebote und Neuigkeiten von uns per E-Mail erhalten möchtest. Deine Einwilligung gilt erst nach Bestätigung:", "",
    `Anmeldung bestätigen: ${url}`, "",
    "Wenn du dich nicht angemeldet hast, ignoriere diese E-Mail einfach. Du kannst dich jederzeit wieder abmelden.", "",
    `Fragen? ${contact.phone} · ${contact.email}`, "", contact.name,
  ].join("\n");
  return { subject: marketingConfirmSubject, html: brandEmailHtml({ title: marketingConfirmSubject, main }), text };
}

/** Footer every later advertising email must append (unsubscribe link). */
export function marketingUnsubscribeFooter(token: string): { html: string; text: string } {
  const url = marketingUnsubscribeUrl(token);
  return {
    html: emailBlocks.p(`Du möchtest keine Angebote mehr erhalten? <a href="${emailBlocks.esc(url)}" style="color:#EAD19F">Hier abmelden</a>.`),
    text: `Abmelden: ${url}`,
  };
}

/** Only confirmed and not unsubscribed records may receive advertising. */
export const canReceiveMarketing = (r: { consent: boolean; confirmed_at: string | null; unsubscribed_at: string | null }) => r.consent && !!r.confirmed_at && !r.unsubscribed_at;
