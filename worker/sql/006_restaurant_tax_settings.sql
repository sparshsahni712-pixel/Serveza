BEGIN;

CREATE TABLE IF NOT EXISTS public.restaurant_tax_settings (
  restaurant_id uuid PRIMARY KEY
    REFERENCES public.restaurants(id) ON DELETE CASCADE,

  tax_enabled boolean NOT NULL DEFAULT false,

  tax_rate numeric(5,2) NOT NULL DEFAULT 0
    CHECK (tax_rate >= 0 AND tax_rate <= 100),

  tax_inclusive boolean NOT NULL DEFAULT false,

  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.restaurant_tax_settings
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.restaurant_tax_settings
  FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation
  ON public.restaurant_tax_settings;

CREATE POLICY tenant_isolation
  ON public.restaurant_tax_settings
  FOR ALL TO public
  USING (restaurant_id = public.current_tenant_id())
  WITH CHECK (restaurant_id = public.current_tenant_id());

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.restaurant_tax_settings
  TO serveza_app;

COMMIT;
