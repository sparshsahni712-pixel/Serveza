-- Serveza Phase 3: Customer checkout fields
-- Apply to Neon STAGING only.

BEGIN;

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_address text;

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS idempotency_key uuid;

CREATE UNIQUE INDEX IF NOT EXISTS
idx_orders_restaurant_idempotency
ON public.orders (restaurant_id, idempotency_key)
WHERE idempotency_key IS NOT NULL;

COMMIT;
