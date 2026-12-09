import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const tokenInput = (d: unknown) => z.object({ token: z.string().uuid() }).parse(d);

export const confirmMarketingConsent = createServerFn({ method: "POST" }).inputValidator(tokenInput).handler(async ({ data }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row } = await supabaseAdmin.from("marketing_consents").select("id, consent, confirmed_at, unsubscribed_at").eq("token", data.token).maybeSingle();
  if (!row || !row.consent) return { ok: false as const };
  if (!row.confirmed_at && !row.unsubscribed_at) await supabaseAdmin.from("marketing_consents").update({ confirmed_at: new Date().toISOString() }).eq("id", row.id);
  return { ok: true as const, unsubscribed: !!row.unsubscribed_at };
});

export const unsubscribeMarketing = createServerFn({ method: "POST" }).inputValidator(tokenInput).handler(async ({ data }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row } = await supabaseAdmin.from("marketing_consents").select("id, email").eq("token", data.token).maybeSingle();
  if (!row) return { ok: false as const };
  // Withdraw for this address everywhere, not only for this one record.
  await supabaseAdmin.from("marketing_consents").update({ unsubscribed_at: new Date().toISOString() }).ilike("email", row.email.replace(/[%_\\]/g, "\\$&")).is("unsubscribed_at", null);
  return { ok: true as const };
});
