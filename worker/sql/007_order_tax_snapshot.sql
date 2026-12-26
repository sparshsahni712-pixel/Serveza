
-- Serveza Phase 3: Preserve tax configuration on each order.
-- Apply to Neon STAGING only after review.

BEGIN;

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS tax_enabled boolean
NOT NULL DEFAULT false;

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS tax_rate numeric(5,2)
NOT NULL DEFAULT 0
CHECK (tax_rate >= 0 AND tax_rate <= 100);

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS tax_inclusive boolean
NOT NULL DEFAULT false;

COMMIT;
