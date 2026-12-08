import { describe, expect, test } from "bun:test";
import { isOrderReference, matchesStoredPayment, paymentRestartBlockReason } from "./payment-verification";

const now = new Date("2026-12-08T12:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
const id = "11111111-2222-3333-4444-555555555555";

describe("Zahlung erneut starten", () => {
  test("failed order within 48 h can restart", () => expect(paymentRestartBlockReason({ status: "payment_failed", created_at: hoursAgo(47) }, now)).toBeNull());
  test("unpaid order older than 48 h cannot", () => expect(paymentRestartBlockReason({ status: "awaiting_payment", created_at: hoursAgo(49) }, now)).not.toBeNull());
  test("paid order cannot", () => expect(paymentRestartBlockReason({ status: "paid", created_at: hoursAgo(1) }, now)).not.toBeNull());
  test("restart references map to the same order", () => {
    expect(isOrderReference(`${id}-2`, id)).toBe(true);
    expect(isOrderReference(`${id}-x`, id)).toBe(false);
    expect(matchesStoredPayment({ id: "c", status: "PAID", reference: `${id}-3`, amount: 60, currency: "EUR" }, { checkoutId: "c", orderId: id, totalCents: 6000, currency: "EUR" })).toBe(true);
  });
});
