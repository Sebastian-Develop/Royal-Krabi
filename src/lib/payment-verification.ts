/** First checkout uses the order ID; payment restarts use "<orderId>-<n>" because SumUp references must be unique. */
export const isOrderReference = (reference: string, orderId: string) => reference === orderId || (reference.startsWith(`${orderId}-`) && /^\d+$/.test(reference.slice(orderId.length + 1)));
export const PAYMENT_RESTART_MAX_AGE_MS = 48 * 60 * 60 * 1000;
export const RESTARTABLE_STATUSES = ["awaiting_payment", "payment_failed", "payment_setup_failed"] as const;
/** Shared rule for the customer "Zahlung erneut starten" action. */
export function paymentRestartBlockReason(order: { status: string; created_at: string }, now: Date): string | null {
  if (order.status === "paid") return "Diese Bestellung ist bereits bezahlt.";
  if (!(RESTARTABLE_STATUSES as readonly string[]).includes(order.status)) return "Für diese Bestellung kann keine Zahlung gestartet werden.";
  if (now.getTime() - Date.parse(order.created_at) > PAYMENT_RESTART_MAX_AGE_MS) return "Diese Bestellung ist älter als 48 Stunden. Bitte bestellen Sie erneut oder rufen Sie uns an.";
  return null;
}
export type ProviderCheckout = { id: string; status: string; reference: string; amount: number; currency: string };
/** A status claim alone is never proof of payment for our order. */
export function matchesStoredPayment(checkout: ProviderCheckout, expected: { checkoutId: string; orderId: string; totalCents: number; currency: string }): boolean {
  const cents = checkout.amount * 100;
  return checkout.id === expected.checkoutId && isOrderReference(checkout.reference, expected.orderId)
    && checkout.currency === expected.currency && Number.isFinite(cents)
    && Math.abs(cents - Math.round(cents)) < 0.000001 && Math.round(cents) === expected.totalCents;
}