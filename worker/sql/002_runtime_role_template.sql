-- Run as the Neon database owner in the Neon SQL Editor.
-- Replace the password with a unique strong password before running.
-- Configure Cloudflare Hyperdrive with the serveza_app connection string, NEVER neondb_owner.

CREATE ROLE serveza_app LOGIN PASSWORD 'REPLACE_WITH_A_UNIQUE_LONG_PASSWORD'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;

GRANT CONNECT ON DATABASE serveza TO serveza_app;
GRANT USAGE ON SCHEMA public TO serveza_app;

-- Better Auth's own tables (not tenant RLS tables).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public."user", public.session, public.account, public.verification
TO serveza_app;

-- Tenant tables: RLS remains enabled and FORCE RLS remains in effect.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.restaurants,
  public.restaurant_memberships,
  public.branches,
  public.branch_memberships,
  public.roles,
  public.role_permissions,
  public.membership_roles,
  public.invitations,
  public.audit_logs
TO serveza_app;
GRANT SELECT ON TABLE public.permissions TO serveza_app;
GRANT EXECUTE ON FUNCTION public.current_tenant_id() TO serveza_app;

-- Verify this role is not privileged and is not a table owner.
SELECT rolname, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls
FROM pg_roles WHERE rolname = 'serveza_app';
