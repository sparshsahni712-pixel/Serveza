
-- Serveza Phase 3: Operational permissions
-- Run on Neon STAGING only.

BEGIN;

DO $$
DECLARE
  tenant_row RECORD;
BEGIN
  FOR tenant_row IN
    SELECT id FROM public.restaurants
  LOOP
    PERFORM set_config(
      'app.current_tenant_id',
      tenant_row.id::text,
      true
    );

    INSERT INTO public.role_permissions
      (id, restaurant_id, role_id, permission_key)
    SELECT
      gen_random_uuid(),
      r.restaurant_id,
      r.id,
      p.permission_key
    FROM public.roles r
    CROSS JOIN (
      VALUES
        ('menu.view'),
        ('menu.manage'),
        ('order.view'),
        ('order.manage'),
        ('kitchen.update')
    ) AS p(permission_key)
    WHERE r.restaurant_id = tenant_row.id
      AND (
        r.name IN ('Owner', 'Admin')
        OR (
          r.name = 'Manager'
          AND p.permission_key IN (
            'menu.view',
            'order.view',
            'order.manage',
            'kitchen.update'
          )
        )
        OR (
          r.name = 'Staff'
          AND p.permission_key IN (
            'order.view',
            'kitchen.update'
          )
        )
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.role_permissions existing
        WHERE existing.restaurant_id = r.restaurant_id
          AND existing.role_id = r.id
          AND existing.permission_key = p.permission_key
      );
  END LOOP;
END $$;

COMMIT;
