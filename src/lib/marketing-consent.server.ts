import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { marketingConfirmEmail, marketingConsentText } from "./marketing-consent";
import { paymentReminderFrom } from "./payment-reminder";

type Admin = SupabaseClient<Database>;

/** Stores the checkout choice (yes or no) and sends the double-opt-in mail for a yes. Never blocks the purchase. */
export async function recordCheckoutConsent(admin: Admin, input: { email: string; consent: boolean; orderId: string }): Promise<void> {
  try {
    const { data: row, error } = await admin.from("marketing_consents")
      .insert({ email: input.email.trim(), consent: input.consent, consent_text: marketingConsentText, source: "checkout", order_id: input.orderId })
      .select("id, token").single();
    if (error || !row) { console.error("[marketing-consent] Speichern fehlgeschlagen:", error?.message); return; }
    if (!input.consent) return;
    const mail = marketingConfirmEmail(row.token);
    const { sendOrderEmailResult } = await import("./order-email");
    const outcome = await sendOrderEmailResult({ to: input.email, subject: mail.subject, html: mail.html, text: mail.text, from: paymentReminderFrom, idempotencyKey: `marketing-doi-${row.id}` });
    if (outcome.accepted) await admin.from("marketing_consents").update({ confirmation_sent_at: new Date().toISOString() }).eq("id", row.id);
    else console.error("[marketing-consent] Bestätigungsmail fehlgeschlagen:", outcome.error);
  } catch (e) { console.error("[marketing-consent] Fehler:", e instanceof Error ? e.message : "unbekannt"); }
}
