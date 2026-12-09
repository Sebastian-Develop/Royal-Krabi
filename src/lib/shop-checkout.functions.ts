import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { buildOrderLines, centsToAmount, checkoutRequestSchema, orderTotalCents, validityMonthsFor } from "./shop-checkout";
import { checkoutDiscount, isTestCode, normalizeDiscountCode } from "./discount";
import { christmasBonusLines } from "./christmas-bonus";

const GENERIC_ERROR = "Die Bestellung konnte nicht übermittelt werden. Bitte versuchen Sie es erneut oder kontaktieren Sie uns telefonisch oder per E-Mail.";

export type CreateCheckoutResult =
  | { ok: true; orderId: string; token: string; hostedUrl: string }
  | { ok: false; error: string; restart?: true };

/**
 * Nimmt eine Bestellung entgegen: prüft Eingaben, Preise und Rabatt serverseitig,
 * speichert Bestellung, Positionen und Zahlungsversuch und erstellt den
 * SumUp Hosted Checkout. Erfolg bedeutet: Weiterleitung zur Zahlungsseite,
 * noch keine bezahlte Bestellung.
 */
export const createShopCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutRequestSchema.parse(input))
  .handler(async ({ data }): Promise<CreateCheckoutResult> => {
    const { canCreatePayment, isPaymentPreview, sumupCallbackUrl } = await import("./launch");
    const hostname = new URL(getRequest().url).hostname;
    if (!canCreatePayment(hostname)) return { ok: false, error: "Der Kauf ist auf dieser Adresse nicht freigegeben. Lokale Entwicklung löst keine Zahlungen aus." };
    if (data.items.some(item => item.productId === "preview-test-1-eur") && !isPaymentPreview(hostname)) return { ok: false, error: "Der Testartikel ist ausschließlich im Vorschau-Testzugang erhältlich." };
    const built = buildOrderLines(data.items);
    if ("error" in built) return { ok: false, error: built.error };
    const subtotalCents = orderTotalCents(built.lines);

    // Der separate Vorschau-Testcode wird ausschließlich serverseitig geprüft.
    let discountCents = 0;
    let discountCode = "";
    if (data.discountCode) {
      const discount = checkoutDiscount(built.lines, data.discountCode, new Date(), hostname);
      if (!discount.ok) return { ok: false, error: discount.error };
      discountCents = discount.discountCents;
      discountCode = normalizeDiscountCode(data.discountCode);
    }
    const totalCents = subtotalCents - discountCents;
    // Automatic Christmas bonus: recomputed server-side from catalog lines, stored with the order (0 €, total unchanged).
    const bonusLines = christmasBonusLines(built.lines, new Date(), discountCode);

    // No new orders, stored customer data or payment sessions before legal release.
    const { CURRENT_ORDER_LEGAL_VERSION, orderLegalReleaseError } = await import('./legal-texts');
    const releaseError = orderLegalReleaseError();
    if (releaseError || !CURRENT_ORDER_LEGAL_VERSION) return { ok: false, error: releaseError ?? GENERIC_ERROR };

    const apiKey = process.env["SUMUP_API_KEY"];
    if (!apiKey) return { ok: false, error: "Die Online-Zahlung ist derzeit nicht erreichbar. Bitte kontaktieren Sie uns telefonisch oder per E-Mail." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sumupCreateCheckout, sumupFindCheckoutByReference, sumupMerchantCode } = await import("./shop-checkout.server");

    // Wiederholungsschlüssel: dieselbe Übermittlung liefert die vorhandene Bestellung.
    const { data: existing } = await supabaseAdmin
      .from("shop_orders")
      .select("id, access_token, status, discount_cents, discount_code")
      .eq("submission_key", data.submissionKey)
      .maybeSingle();
    if (existing) {
      if (existing.status === "paid") return { ok: false, error: "Diese Bestellung wurde bereits bezahlt." };
      // Alte nicht mehr gültige Rabattseiten werden nicht erneut ausgegeben.
      if (existing.discount_cents > 0 && !isTestCode(existing.discount_code)) {
        await supabaseAdmin.from("shop_payment_attempts").update({ status: "EXPIRED" }).eq("order_id", existing.id).eq("status", "PENDING");
        await supabaseAdmin.from("shop_orders").update({ status: "payment_failed" }).eq("id", existing.id).neq("status", "paid");
        return { ok: false, restart: true, error: "Der bisherige Rabatt ist nicht mehr gültig. Bitte senden Sie die Bestellung zum aktuellen Preis erneut ab." };
      }
      const { data: openAttempt } = await supabaseAdmin
        .from("shop_payment_attempts")
        .select("hosted_checkout_url")
        .eq("order_id", existing.id)
        .eq("status", "PENDING")
        .maybeSingle();
      if (openAttempt?.hosted_checkout_url) {
        return { ok: true, orderId: existing.id, token: existing.access_token, hostedUrl: openAttempt.hosted_checkout_url };
      }
      return { ok: false, error: "Diese Bestellung wurde bereits übermittelt. Bitte kontaktieren Sie uns bei Fragen." };
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from("shop_orders")
      .insert({
        status: "awaiting_payment",
        full_name: data.fullName,
        email: data.email,
        phone: data.phone,
        delivery: built.lines.every(line => line.kind === "test") ? "none" : data.delivery,
        street: data.street,
        postal_code: data.postalCode,
        city: data.city,
        country: data.country,
        recipient: data.recipient,
        gift_text: data.giftText,
        notes: data.notes,
        total_cents: totalCents,
        currency: "EUR",
        discount_code: discountCode,
        discount_cents: discountCents,
        submission_key: data.submissionKey,
        legal_version: CURRENT_ORDER_LEGAL_VERSION,
        is_test: built.lines.some(line => line.kind === "test") || isTestCode(discountCode),
      })
      .select("id, access_token")
      .single();
    if (orderError || !order) {
      // Gleichzeitige doppelte Übermittlung: der eindeutige Wiederholungsschlüssel greift.
      if (orderError?.code === "23505") {
        const { data: race } = await supabaseAdmin.from("shop_orders").select("id, access_token").eq("submission_key", data.submissionKey).maybeSingle();
        if (race) {
          const { data: openAttempt } = await supabaseAdmin.from("shop_payment_attempts").select("hosted_checkout_url").eq("order_id", race.id).eq("status", "PENDING").maybeSingle();
          if (openAttempt?.hosted_checkout_url) return { ok: true, orderId: race.id, token: race.access_token, hostedUrl: openAttempt.hosted_checkout_url };
        }
      }
      console.error("[shop-checkout] Bestellung konnte nicht gespeichert werden:", orderError?.message);
      return { ok: false, error: GENERIC_ERROR };
    }

    const { error: itemsError } = await supabaseAdmin.from("shop_order_items").insert(
      [...built.lines, ...bonusLines].map(line => ({
        order_id: order.id,
        product_id: line.productId,
        product_name: line.name,
        product_kind: line.kind,
        quantity: line.quantity,
        unit_price_cents: line.unitPriceCents,
        subtotal_cents: line.subtotalCents,
        validity_months: validityMonthsFor(line.kind),
      })),
    );
    const { data: attempt, error: attemptError } = itemsError
      ? { data: null, error: itemsError }
      : await supabaseAdmin.from("shop_payment_attempts").insert({ order_id: order.id, status: "PENDING" }).select("id").single();
    if (attemptError || !attempt) {
      console.error("[shop-checkout] Positionen/Zahlungsversuch konnten nicht gespeichert werden:", attemptError?.message);
      await supabaseAdmin.from("shop_orders").delete().eq("id", order.id);
      return { ok: false, error: GENERIC_ERROR };
    }

    // Optional advertising consent (yes or no) with double opt-in; never blocks the purchase.
    if (!built.lines.every(line => line.kind === "test") || data.marketingConsent) {
      const { recordCheckoutConsent } = await import("./marketing-consent.server");
      await recordCheckoutConsent(supabaseAdmin, { email: data.email, consent: data.marketingConsent, orderId: order.id });
    }

    const origin = new URL(getRequest().url).origin;
    const redirectUrl = `${origin}/bestellung-bestaetigt?bestellung=${order.id}&schluessel=${order.access_token}`;
    const webhookUrl = sumupCallbackUrl;
    let checkout: { id: string; hostedUrl: string; status: string } | null = null;
    try {
      const merchantCode = await sumupMerchantCode(apiKey);
      const recheck = checkoutDiscount(built.lines, discountCode, new Date(), hostname);
      if (!recheck.ok || recheck.discountCents !== discountCents) throw new Error("Rabattfrist während der Vorbereitung abgelaufen; bitte erneut zum aktuellen Preis bestellen.");
      checkout = await sumupCreateCheckout(apiKey, {
        amount: centsToAmount(totalCents),
        reference: order.id,
        description: built.lines.some(line => line.kind === "test") ? "Royal Krabi – echter Testkauf" : "Royal Krabi Gutschein-/Abo-Bestellung",
        merchantCode,
        redirectUrl,
        webhookUrl,
      });
    } catch (error) {
      // Unklarer Ausgang (z. B. Timeout): erst nach einer möglicherweise bereits
      // erstellten Session suchen, statt blind eine zweite zu erzeugen.
      console.error("[shop-checkout] SumUp-Checkout fehlgeschlagen:", error instanceof Error ? error.message : "unbekannt");
      try { checkout = await sumupFindCheckoutByReference(apiKey, order.id); } catch { checkout = null; }
      if (!checkout || !checkout.hostedUrl) {
        await supabaseAdmin.from("shop_payment_attempts").update({ status: "FAILED" }).eq("id", attempt.id);
        await supabaseAdmin.from("shop_orders").update({ status: "payment_setup_failed" }).eq("id", order.id);
        return { ok: false, error: "SumUp konnte die Zahlungsseite für diesen Betrag nicht bereitstellen. Es wurde keine Zahlung bestätigt; der Preis bleibt unverändert. Bitte versuchen Sie es erneut oder kontaktieren Sie uns." };
      }
    }
    await supabaseAdmin
      .from("shop_payment_attempts")
      .update({ sumup_checkout_id: checkout.id, hosted_checkout_url: checkout.hostedUrl, status: checkout.status })
      .eq("id", attempt.id);

    // Keine E-Mail vor der Zahlung: Der Bestelleingang wird auf der Website
    // bestätigt (Statusseite „Zahlung ausstehend"); Kunden- und Betreiber-E-Mail
    // gehen erst nach unabhängig verifizierter Zahlung raus.
    return { ok: true, orderId: order.id, token: order.access_token, hostedUrl: checkout.hostedUrl };
  });

export type RestartPaymentResult = { ok: true; hostedUrl: string } | { ok: false; paid?: true; error: string };

/**
 * Startet die Zahlung einer unbezahlten Bestellung erneut (höchstens 48 h alt).
 * Prüft zuerst jeden offenen SumUp-Checkout; ein noch offener wird wiederverwendet,
 * damit pro Bestellung nie zwei Zahlungsseiten gleichzeitig offen sind.
 */
export const restartShopPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid(), token: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<RestartPaymentResult> => {
    const { canCreatePayment, isPaymentPreview, sumupCallbackUrl } = await import("./launch");
    const hostname = new URL(getRequest().url).hostname;
    if (!canCreatePayment(hostname)) return { ok: false, error: "Der Kauf ist auf dieser Adresse nicht freigegeben." };
    const apiKey = process.env["SUMUP_API_KEY"];
    if (!apiKey) return { ok: false, error: "Die Online-Zahlung ist derzeit nicht erreichbar. Bitte kontaktieren Sie uns." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { verifyStoredPayment } = await import("./shop-payment.server");
    const { paymentRestartBlockReason } = await import("./payment-verification");
    const { sumupCreateCheckout, sumupFindCheckoutByReference, sumupMerchantCode } = await import("./shop-checkout.server");

    const { data: order } = await supabaseAdmin.from("shop_orders").select("id, status, access_token, created_at, total_cents, is_test, discount_cents, discount_code").eq("id", data.orderId).maybeSingle();
    if (!order || order.access_token !== data.token) return { ok: false, error: "Bestellung nicht gefunden." };
    if (order.is_test && !isPaymentPreview(hostname)) return { ok: false, error: "Testkäufe sind nur im Vorschau-Testzugang möglich." };
    if (order.discount_cents > 0 && !isTestCode(order.discount_code)) return { ok: false, error: "Der Rabatt dieser Bestellung ist nicht mehr gültig. Bitte bestellen Sie zum aktuellen Preis erneut." };
    const blocked = paymentRestartBlockReason(order, new Date());
    if (blocked) return order.status === "paid" ? { ok: false, paid: true, error: blocked } : { ok: false, error: blocked };

    // Double-payment guard: verify every not-final checkout at SumUp before anything new.
    const { data: attempts } = await supabaseAdmin.from("shop_payment_attempts").select("id, sumup_checkout_id, hosted_checkout_url, status").eq("order_id", order.id).order("created_at", { ascending: true });
    for (const a of attempts ?? []) {
      if (a.status === "FAILED" || a.status === "EXPIRED") continue;
      if (!a.sumup_checkout_id) return { ok: false, error: "Eine Zahlungsseite wird gerade vorbereitet. Bitte laden Sie die Seite in einer Minute neu." };
      let status: string;
      try { status = await verifyStoredPayment(supabaseAdmin, apiKey, a.sumup_checkout_id); }
      catch { return { ok: false, error: "Der Zahlungsstatus konnte nicht geprüft werden. Bitte versuchen Sie es später erneut." }; }
      if (status === "PAID") return { ok: false, paid: true, error: "Diese Bestellung ist bereits bezahlt." };
      if (status === "PENDING" && a.hosted_checkout_url) return { ok: true, hostedUrl: a.hosted_checkout_url };
      if (status === "PENDING") await supabaseAdmin.from("shop_payment_attempts").update({ status: "EXPIRED" }).eq("id", a.id).eq("status", "PENDING");
    }

    // Unique partial index allows only one PENDING attempt per order (parallel clicks lose here).
    const { data: attempt, error: attemptError } = await supabaseAdmin.from("shop_payment_attempts").insert({ order_id: order.id, status: "PENDING" }).select("id").single();
    if (attemptError || !attempt) return { ok: false, error: "Eine Zahlungsseite ist bereits geöffnet. Bitte laden Sie die Seite neu." };
    const reference = `${order.id}-${(attempts?.length ?? 0) + 1}`;
    const origin = new URL(getRequest().url).origin;
    let checkout: { id: string; hostedUrl: string; status: string } | null = null;
    try {
      checkout = await sumupCreateCheckout(apiKey, {
        amount: centsToAmount(order.total_cents), reference,
        description: order.is_test ? "Royal Krabi – echter Testkauf" : "Royal Krabi Gutschein-/Abo-Bestellung",
        merchantCode: await sumupMerchantCode(apiKey),
        redirectUrl: `${origin}/bestellung-bestaetigt?bestellung=${order.id}&schluessel=${order.access_token}`,
        webhookUrl: sumupCallbackUrl,
      });
    } catch (error) {
      console.error("[shop-checkout] Neuer SumUp-Checkout fehlgeschlagen:", error instanceof Error ? error.message : "unbekannt");
      try { checkout = await sumupFindCheckoutByReference(apiKey, reference); } catch { checkout = null; }
    }
    if (!checkout?.hostedUrl) {
      await supabaseAdmin.from("shop_payment_attempts").update({ status: "FAILED" }).eq("id", attempt.id);
      return { ok: false, error: "SumUp konnte keine Zahlungsseite bereitstellen. Es wurde nichts abgebucht. Bitte versuchen Sie es später erneut oder rufen Sie uns an." };
    }
    await supabaseAdmin.from("shop_payment_attempts").update({ sumup_checkout_id: checkout.id, hosted_checkout_url: checkout.hostedUrl, status: checkout.status }).eq("id", attempt.id);
    await supabaseAdmin.from("shop_orders").update({ status: "awaiting_payment" }).eq("id", order.id).in("status", ["payment_failed", "payment_setup_failed"]);
    return { ok: true, hostedUrl: checkout.hostedUrl };
  });

export type ShopOrderStatus = "paid" | "pending" | "failed" | "not_found";
export interface ShopOrderStatusResult {
  status: ShopOrderStatus;
  /** Tatsächlicher Bestelleingang (ISO), soweit die Bestellung gefunden wurde. */
  orderedAt?: string;
  /** Tatsächlicher Zahlungsbestätigungszeitpunkt (ISO), nur bei bezahlten Bestellungen. */
  paidAt?: string | undefined;
}

/**
 * Prüft den Zahlungsstatus einer Bestellung unabhängig bei SumUp.
 * Nur mit Bestellnummer und geheimem Zugriffsschlüssel abrufbar;
 * „bezahlt" wird ausschließlich nach bestätigtem SumUp-Status gemeldet.
 */
export const getShopOrderStatus = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid(), token: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<ShopOrderStatusResult> => {
    const apiKey = process.env["SUMUP_API_KEY"];
    if (!apiKey) return { status: "pending" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { verifyStoredPayment } = await import("./shop-payment.server");

    const { data: order } = await supabaseAdmin
      .from("shop_orders")
      .select("id, status, access_token, created_at, paid_at")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order || order.access_token !== data.token) return { status: "not_found" };
    if (order.status === "paid") return { status: "paid", orderedAt: order.created_at, paidAt: order.paid_at ?? undefined };

    const { data: attempt } = await supabaseAdmin
      .from("shop_payment_attempts")
      .select("id, sumup_checkout_id")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!attempt?.sumup_checkout_id) return { status: "pending", orderedAt: order.created_at };

    try {
      const status = await verifyStoredPayment(supabaseAdmin, apiKey, attempt.sumup_checkout_id);
      if (status === "PAID") {
        const { data: fresh } = await supabaseAdmin.from("shop_orders").select("paid_at").eq("id", order.id).maybeSingle();
        return { status: "paid", orderedAt: order.created_at, paidAt: fresh?.paid_at ?? undefined };
      }
      if (status === "FAILED" || status === "EXPIRED") return { status: "failed", orderedAt: order.created_at };
      return { status: "pending", orderedAt: order.created_at };
    } catch (error) {
      console.error("[shop-checkout] Statusabfrage fehlgeschlagen:", error instanceof Error ? error.message : "unbekannt");
      return { status: "pending", orderedAt: order.created_at };
    }
  });
