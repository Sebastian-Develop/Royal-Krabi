import { describe, expect, test } from "bun:test";
import { reminderBlockReason, paymentReminderEmail, paymentReminderSubject, paymentReminderFrom } from "./payment-reminder";

const now = new Date("2026-12-08T15:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
const base = { status: "awaiting_payment", created_at: hoursAgo(25), email: "kunde@example.de", reminder_sent_at: null, is_test: false };

describe("payment reminder eligibility", () => {
  test("unpaid order 25 h old is eligible", () => expect(reminderBlockReason(base, now)).toBeNull());
  test("failed payment is eligible", () => expect(reminderBlockReason({ ...base, status: "payment_failed" }, now)).toBeNull());
  test("younger than 24 h is not", () => expect(reminderBlockReason({ ...base, created_at: hoursAgo(23.9) }, now)).not.toBeNull());
  test("older than 48 h is not", () => expect(reminderBlockReason({ ...base, created_at: hoursAgo(49) }, now)).not.toBeNull());
  test("paid order never", () => expect(reminderBlockReason({ ...base, status: "paid" }, now, true)).not.toBeNull());
  test("test purchase never, even manually", () => expect(reminderBlockReason({ ...base, is_test: true }, now, true)).not.toBeNull());
  test("automatic run skips an order already reminded (also manually)", () => expect(reminderBlockReason({ ...base, reminder_sent_at: hoursAgo(1) }, now)).not.toBeNull());
  test("manual send allowed again after earlier reminder", () => expect(reminderBlockReason({ ...base, reminder_sent_at: hoursAgo(1), created_at: hoursAgo(80) }, now, true)).toBeNull());
  test("invalid email skipped", () => expect(reminderBlockReason({ ...base, email: "kein-at" }, now)).not.toBeNull());
  test("manual send ignores the time window", () => expect(reminderBlockReason({ ...base, created_at: hoursAgo(1) }, now, true)).toBeNull());
});

describe("payment reminder email", () => {
  const mail = paymentReminderEmail({ fullName: "Anna Muster", totalCents: 12000, payUrl: "https://pay.example/x", lines: [{ name: "Gutschein 60 Min.", quantity: 2, subtotalCents: 12000 }] });
  test("subject and sender", () => { expect(mail.subject).toBe(paymentReminderSubject); expect(paymentReminderFrom).toBe("Royal Krabi Serenity Thaimassage <kontakt@royalkrabi-thaimassage.de>"); });
  test("first name, button, phone, hours, no discount", () => {
    expect(mail.text).toContain("Hallo Anna,");
    expect(mail.html).toContain("Zahlung jetzt abschließen");
    expect(mail.subject).toBe("Deine Zahlung bei Royal Krabi ist noch offen");
    expect(mail.text).toContain("kontakt@royalkrabi-thaimassage.de");
    expect(mail.html).toContain("https://pay.example/x");
    expect(mail.text).toContain("069 60511884");
    expect(mail.text).toContain("Dienstag bis Samstag 10:00–20:00 Uhr");
    expect(mail.text.toLowerCase()).not.toContain("rabatt");
  });
});
