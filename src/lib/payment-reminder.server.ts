import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { PAYMENT_REMINDER_KIND, REMINDER_CLAIM_TTL_MS, REMINDER_MAX_AGE_MS, REMINDER_MIN_AGE_MS, REMINDER_STATUSES, paymentReminderEmail, paymentReminderFrom, reminderBlockReason } from "./payment-reminder";

type Admin = SupabaseClient<Database>;
const SITE = "https://royalkrabi-thaimassage.de";
export type ReminderResult = { sent: boolean; reason?: string };

/** Sends at most one reminder per order: atomic DB claim + provider idempotency key. */
export async function sendPaymentReminder(admin: Admin, orderId: string, opts: { manual?: boolean; now?: Date } = {}): Promise<ReminderResult> {
  const now = opts.now ?? new Date();
  const { data: order } = await admin.from("shop_orders").select("id, status, created_at, email, full_name, total_cents, access_token, reminder_sent_at, reminder_count, is_test").eq("id", orderId).maybeSingle();
  if (!order) return { sent: false, reason: "Bestellung nicht gefunden." };
  const early = reminderBlockReason(order, now, opts.manual);
  if (early) return { sent: false, reason: early };

  // Re-check payment with SumUp right before sending, so nobody who just paid is reminded.
  const { data: attempt } = await admin.from("shop_payment_attempts").select("sumup_checkout_id, hosted_checkout_url, status").eq("order_id", order.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  let checkoutStatus = attempt?.status ?? "";
  const apiKey = process.env["SUMUP_API_KEY"];
  if (opts.manual && !apiKey) return { sent: false, reason: "Zahlungsstatus kann nicht geprüft werden (SumUp nicht erreichbar)." };
  if (attempt?.sumup_checkout_id && apiKey) {
    const { verifyStoredPayment } = await import("./shop-payment.server");
    try { checkoutStatus = await verifyStoredPayment(admin, apiKey, attempt.sumup_checkout_id); }
    catch (e) { console.error("[payment-reminder] Statusprüfung fehlgeschlagen:", e instanceof Error ? e.message : "unbekannt"); return { sent: false, reason: "Zahlungsstatus konnte nicht geprüft werden." }; }
    if (checkoutStatus === "PAID") return { sent: false, reason: "Die Bestellung wurde inzwischen bezahlt." };
  }

  const staleBefore = new Date(now.getTime() - REMINDER_CLAIM_TTL_MS).toISOString();
  let claim = admin.from("shop_orders").update({ reminder_claimed_at: now.toISOString() })
    .eq("id", order.id).eq("is_test", false).in("status", [...REMINDER_STATUSES])
    .or(`reminder_claimed_at.is.null,reminder_claimed_at.lt.${staleBefore}`);
  // Automatic runs only claim never-reminded orders; a manual send therefore makes them skip it.
  if (!opts.manual) claim = claim.is("reminder_sent_at", null);
  const { data: claimed } = await claim.select("id").maybeSingle();
  if (!claimed) return { sent: false, reason: "Erinnerung wird bereits gesendet oder ist nicht mehr nötig." };

  const { data: items } = await admin.from("shop_order_items").select("product_name, quantity, subtotal_cents").eq("order_id", order.id);
  void checkoutStatus;
  const payUrl = `${SITE}/bestellung-bestaetigt?bestellung=${order.id}&schluessel=${order.access_token}`;
  const mail = paymentReminderEmail({ fullName: order.full_name, totalCents: order.total_cents, payUrl, lines: (items ?? []).map(i => ({ name: i.product_name, quantity: i.quantity, subtotalCents: i.subtotal_cents })) });
  const { sendOrderEmailResult } = await import("./order-email");
  const outcome = await sendOrderEmailResult({ to: order.email, subject: mail.subject, html: mail.html, text: mail.text, from: paymentReminderFrom, idempotencyKey: opts.manual ? `payment-reminder-${order.id}-manual-${order.reminder_count + 1}` : `payment-reminder-${order.id}` });
  await admin.from("shop_email_events").insert({ order_id: order.id, kind: PAYMENT_REMINDER_KIND, success: outcome.accepted, error: outcome.error, provider_id: outcome.providerId, provider_status: outcome.status });
  if (!outcome.accepted) {
    console.error("[payment-reminder] Versand fehlgeschlagen:", order.id, outcome.error);
    await admin.from("shop_orders").update({ reminder_claimed_at: null }).eq("id", order.id);
    return { sent: false, reason: outcome.error ?? "Versand fehlgeschlagen." };
  }
  await admin.from("shop_orders").update({ reminder_sent_at: new Date().toISOString(), reminder_count: order.reminder_count + 1, reminder_claimed_at: null }).eq("id", order.id);
  return { sent: true };
}

export async function runPaymentReminders(admin: Admin, now = new Date()): Promise<{ checked: number; sent: number }> {
  const { data } = await admin.from("shop_orders").select("id")
    .in("status", [...REMINDER_STATUSES]).is("reminder_sent_at", null).eq("is_test", false)
    .lt("created_at", new Date(now.getTime() - REMINDER_MIN_AGE_MS).toISOString())
    .gt("created_at", new Date(now.getTime() - REMINDER_MAX_AGE_MS).toISOString()).limit(25);
  let sent = 0;
  for (const row of data ?? []) {
    try { if ((await sendPaymentReminder(admin, row.id, { now })).sent) sent++; }
    catch (e) { console.error("[payment-reminder] Fehler:", row.id, e instanceof Error ? e.message : "unbekannt"); }
  }
  return { checked: data?.length ?? 0, sent };
}
