# Serveza

Serveza is a multi-tenant restaurant operations SaaS frontend. This branch contains the Phase 1 interface plus a Phase 2 authentication/backend staging implementation.

## Project layout
- `src/` — existing React + TypeScript + Vite frontend.
- `worker/` — Cloudflare Worker API, Better Auth server configuration, Drizzle schema and SQL setup files.
- `worker/sql/001_better_auth_tables.sql` — creates Better Auth tables only; it does not recreate Serveza's ten application tables.
- `worker/sql/002_runtime_role_template.sql` — restricted runtime database-role template.
- `PHASE_2_STATUS.md` — exact implementation status and known limitations.

## Local development

### 1. Frontend
1. Copy `.env.example` to `.env.local`.
2. Keep `VITE_API_BASE_URL=http://localhost:8787` for the local Worker.
3. From the repository root, run `npm install` (this generates a fresh lockfile for the added Better Auth dependency), then `npm run dev`.

### 2. Worker
1. Open `worker/` and run `npm install`.
2. Copy `worker/.dev.vars.example` to `worker/.dev.vars`.
3. Set a random `BETTER_AUTH_SECRET` (at least 32 characters), `BETTER_AUTH_URL=http://localhost:8787`, and `APP_ORIGIN=http://localhost:5173`.
4. Create a Cloudflare Hyperdrive binding for a dedicated Neon runtime role, then replace the placeholder ID in `worker/wrangler.jsonc`. Do not use `neondb_owner` as the runtime role.
5. Run `npm run dev` from `worker/`.

### 3. Database setup
1. Review `worker/sql/001_better_auth_tables.sql`. It creates only Better Auth's `user`, `session`, `account`, and `verification` tables. Do not run it if those tables already exist.
2. Review and customize `worker/sql/002_runtime_role_template.sql` before running it as the Neon database owner. Replace the password placeholder.
3. Configure Hyperdrive with the resulting `serveza_app` connection string. Keep connection strings and secrets out of Git.
4. Verify the runtime role is not a table owner and has `rolbypassrls = false`.

## Environment variables

### Frontend (`.env.local`)
- `VITE_API_BASE_URL`: Worker API origin. Use `http://localhost:8787` locally.

### Worker (`worker/.dev.vars`, or Cloudflare Worker secrets/vars)
- `BETTER_AUTH_SECRET`: high-entropy secret, at least 32 characters.
- `BETTER_AUTH_URL`: exact Worker API base URL.
- `APP_ORIGIN`: exact browser frontend origin.
- `HYPERDRIVE`: configured Wrangler binding; do not put its connection string in frontend variables.

## Build and test
From the root: `npm run build`. From `worker/`: `npm run typecheck`. The Worker can be exercised locally with `npm run dev`.

**Important:** this staging branch has not passed these commands in the authoring environment. Run them after installing dependencies, then complete signup/login/logout, cookie, RLS, and two-tenant tests before considering deployment.

## Safety
Never commit `.env.local`, `worker/.dev.vars`, database passwords, Better Auth secrets, or Hyperdrive connection strings. Do not deploy this branch until the outstanding items in `PHASE_2_STATUS.md` are resolved.
