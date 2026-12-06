# Serveza Phase 2 — implementation handoff

**Status: staging implementation, not production-ready.** This archive is intended for upload to the `phase-2-auth` Git branch for review. It is not safe to deploy or use with real customers yet.

## Included in this branch
- Better Auth React client wired to the existing login and registration forms; sign-out is available in the existing profile menu.
- Cloudflare Worker API entry point and Better Auth server factory.
- Neon PostgreSQL connection through Cloudflare Hyperdrive.
- One-time restaurant workspace bootstrap transaction that creates a restaurant, main branch, owner membership, four starter roles, and permission assignments using the existing ten application tables.
- SQL migration for Better Auth's four auth tables only.
- Separate least-privilege database-role SQL template.
- Environment templates and setup notes.

## Not completed
- No successful dependency installation, TypeScript check, frontend build, Worker typecheck, or integration test is claimed.
- No email verification or password-reset email delivery.
- No invitation acceptance flow, rate limiting, or email verification/password-reset email delivery.
- No tenant/branch-scoped CRUD API or complete role/permission enforcement middleware.
- No automated cross-tenant RLS test suite.
- No production domain, Hyperdrive ID, secrets, or deployment configuration.
- The existing `/demo/*` screens remain Phase 1 demo screens; login navigation is not a production dashboard authorization boundary.

## Critical deployment conditions
1. Apply `worker/sql/001_better_auth_tables.sql` only after checking that the four Better Auth tables do not already exist.
2. Review `worker/sql/002_runtime_role_template.sql`, replace its password placeholder, and run it as the database owner. Do not run the Worker with `neondb_owner`.
3. Configure Hyperdrive using the `serveza_app` role. The role must not own tenant tables and must have `BYPASSRLS = false`.
4. Keep the frontend and Worker on the same site in production so cookie and browser credential behavior is reliable. Configure exact origins.
5. Verify every referenced column and run two-tenant isolation tests in a disposable database before any production use.
