CREATE TABLE public.marketing_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  email text NOT NULL,
  consent boolean NOT NULL,
  consent_text text NOT NULL,
  source text NOT NULL DEFAULT 'checkout',
  order_id uuid REFERENCES public.shop_orders(id) ON DELETE SET NULL,
  token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  confirmation_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);
GRANT ALL ON public.marketing_consents TO service_role;
ALTER TABLE public.marketing_consents ENABLE ROW LEVEL SECURITY;
CREATE INDEX marketing_consents_email_idx ON public.marketing_consents (lower(email));
CREATE INDEX marketing_consents_order_idx ON public.marketing_consents (order_id);