# Architecture
Feature-based React app. Routing (`src/app/router.tsx`), layouts (`src/layouts`), shared UI (`src/components/{ui,layout,shared}`) and feature pages (`src/features/*`) are kept separate.
- `src/app/providers/AppProviders.tsx` is the extension point for future auth, tenant and data providers.
- `src/config/apps.ts` defines the Restaurant Admin, Super Admin and Supplier Portal navigation; one `AppShell` renders all three.
- `src/config/tokens.js` holds design tokens and feeds `tailwind.config.js`.
- Feature folders for later phases (orders, menu, tables, inventory, suppliers, customers, staff, reservations, expenses, analytics, reports, subscriptions) hold only `.gitkeep` so Phase 1 contains no business logic.
- No backend, database, auth or payment code exists in Phase 1.
