
-- Serveza Phase 3: Order payment foundation

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method varchar(20)
    NOT NULL DEFAULT 'cash',
  ADD COLUMN IF NOT EXISTS payment_status varchar(20)
    NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_provider varchar(30),
  ADD COLUMN IF NOT EXISTS payment_reference varchar(255),
  ADD COLUMN IF NOT EXISTS payment_session_id varchar(255),
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_payment_method_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_method_check
      CHECK (payment_method IN ('cash', 'online'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_payment_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (
        payment_status IN ('pending', 'paid', 'failed', 'refunded')
      );
  END IF;
END $$;
