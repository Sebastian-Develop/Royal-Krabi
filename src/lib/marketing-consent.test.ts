import { describe, expect, test } from "bun:test";
import { canReceiveMarketing, marketingConfirmEmail, marketingConsentText, marketingUnsubscribeFooter } from "./marketing-consent";
import { checkoutRequestSchema } from "./shop-checkout";

const t = "11111111-1111-4111-8111-111111111111";
describe("marketing consent", () => {
  test("exact checkbox text", () => expect(marketingConsentText).toBe("Ja, ich möchte Angebote und Neuigkeiten per E-Mail erhalten. Abmeldung jederzeit möglich."));
  test("only valid after confirmation and until unsubscribed", () => {
    expect(canReceiveMarketing({ consent: true, confirmed_at: null, unsubscribed_at: null })).toBe(false);
    expect(canReceiveMarketing({ consent: true, confirmed_at: "x", unsubscribed_at: null })).toBe(true);
    expect(canReceiveMarketing({ consent: true, confirmed_at: "x", unsubscribed_at: "y" })).toBe(false);
    expect(canReceiveMarketing({ consent: false, confirmed_at: "x", unsubscribed_at: null })).toBe(false);
  });
  test("confirmation mail links to confirm page", () => expect(marketingConfirmEmail(t).html).toContain(`/newsletter/bestaetigen?token=${t}`));
  test("unsubscribe footer links to unsubscribe page", () => expect(marketingUnsubscribeFooter(t).text).toContain(`/newsletter/abmelden?token=${t}`));
  test("checkout works without the optional checkbox and accepts it", () => {
    const base = { items: [{ productId: "preview-test-1-eur", quantity: 1 }], fullName: "A B", email: "a@b.de", phone: "0691234567", delivery: "none", country: "DE", street: "", postalCode: "", city: "", recipient: "", giftText: "", notes: "", submissionKey: t, acceptTerms: true, acknowledgePrivacy: true };
    const without = checkoutRequestSchema.safeParse(base);
    const withYes = checkoutRequestSchema.safeParse({ ...base, marketingConsent: true });
    expect(without.success && without.data.marketingConsent).toBe(false);
    expect(withYes.success && withYes.data.marketingConsent).toBe(true);
  });
});
