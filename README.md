# Serveza — Phase 1 (foundation)
Manage. Order. Serve. A premium restaurant management SaaS. Phase 1 is UI only.

## Stack
React, TypeScript (strict), Vite, Tailwind CSS 3, React Router, Lucide, React Hook Form, Zod, Recharts (installed, unused).

## Setup
    npm install
    npm run dev      # dev server
    npm run build    # type-check + production build

## Routes
Marketing: `/`, `/features`, `/pricing`, `/about`, `/contact`, `/demo`, `*` (404)
Auth (visual only): `/login`, `/register`, `/forgot-password`
Layout demos: `/demo/admin`, `/demo/super`, `/demo/supplier` (shared `AppShell`, config in `src/config/apps.ts`; sections at `/<base>/:section`), `/demo/customer`, `/demo/kitchen`, `/demo/waiter`

## Structure
`src/app` router · `src/layouts` shells · `src/components/{ui,layout,shared}` · `src/features/*` pages and future modules · `src/config` nav and app configs

## Design system
Tokens in `tailwind.config.js` (ivory, charcoal, terracotta, taupe, sand). Cormorant Garamond headings, DM Sans body.

## Limitations
No backend, auth, payments, database or real data. Forms validate only. Kitchen cards are static samples. See PHASE_1_REPORT.md for verification results.

Docs: ARCHITECTURE.md, DESIGN_SYSTEM.md, ROUTES.md, PHASE_1_REPORT.md

## Quality checks
    npm ci && npm run build
    pip install playwright && playwright install chromium
    python3 qa/browser_test.py   # serves ./dist and runs the browser checks

Fonts are self-hosted via @fontsource packages. See PHASE_1_REPORT.md for results and limitations.
