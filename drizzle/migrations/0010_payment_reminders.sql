ALTER TABLE public.shop_orders
  ADD COLUMN IF NOT EXISTS reminder_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reminder_claimed_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;

UPDATE public.shop_orders o SET is_test = true
WHERE EXISTS (SELECT 1 FROM public.shop_order_items i WHERE i.order_id = o.id AND i.product_kind = 'test')
   OR o.delivery = 'none' OR upper(o.discount_code) = 'TESTCODE20';

CREATE INDEX IF NOT EXISTS shop_orders_reminder_candidates_idx
  ON public.shop_orders (created_at)
  WHERE reminder_sent_at IS NULL AND is_test = false;