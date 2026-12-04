# Phase 1 report (final corrections)
All data is fictional. Nothing is saved, sent, charged or processed. Demo changes live in page state and reset on reload.

## Functional frontend interactions (work in the browser, demo only)
- **Admin / Super Admin / Supplier tables:** search, filter, row details, "Add … (demo)" form with validation, "Remove row (demo)" with confirmation, preview-state switch (data, loading, empty, error).
- **Settings, Global settings, Supplier profile:** editable fields with "Save (demo)" and Reset.
- **Restaurant Admin header:** branch selector changes the active branch label; Alerts opens a notification list with "Mark all as read" (all three roles have alerts).
- **Customer:** menu search, order type, item customisation (size, extras, quantity), demo cart with quantities and total, "Preview order (demo)" (shows that no order was sent), Clear cart, editable profile with "Save (demo)".
- **Kitchen:** station filter, buttons move sample orders between New → Accepted → Preparing → Ready and clear them, Reset demo. Timers are static values.
- **Waiter:** table details, "Mark handed over (demo)" and undo for the ready parcel.
- **Marketing and auth:** FAQ accordion, pricing toggle, mobile nav, form validation (contact, login, register, forgot password).

## Unavailable or backend-dependent (labelled in the UI)
- Real sign-in, accounts and profile account page (Profile menu item "Account … unavailable" is disabled).
- Sending contact messages, password reset emails, registration.
- Placing or paying for orders, QR code generation (shown as "Planned"), real-time orders, inventory calculations, report generation, billing, subscriptions.
- "Mark handed over" is disabled for a parcel that is not ready (sample rule, not a missing feature).

## Role identity
- **Restaurant Admin:** light sidebar, branch selector, KPI cards, bar chart and tables.
- **Super Admin:** dark charcoal sidebar and header ("Platform console"), service status panel, restaurants/subscriptions/support/audit screens.
- **Supplier Portal:** sand sidebar and header (supplier name), order pipeline stages, catalogue, purchase orders, order status, history, profile.
- All three still share one `AppShell` and the `ScreenPage` template, so tables and cards look related. They differ in theme, navigation, header and some panels, not in underlying page structure.

## Accessibility changes
- Skip-to-content link, focus moved to main content after navigation.
- Visible focus outline on all controls; light outline on dark surfaces.
- Escape closes dialogs, menus, the mobile menu and the sidebar drawer, returning focus where applicable. Menus support arrow keys, Home and End and close when focus leaves; tabs support arrows, Home and End.
- Fixed: form labels without a name were not linked; select and input text was invisible on dark screens (kitchen station filter); dropdown text on the dark Super Admin header.
- Not done: screen-reader testing, automated axe audit, full WCAG contrast audit.

## Fonts
- Changed from Google Fonts links to self-hosted `@fontsource/cormorant-garamond` and `@fontsource/dm-sans` (new dependencies), so fonts load without a third-party host. Verified in the browser: all font files returned 200 and both families report as loaded.
- Fallback stacks: Georgia / Times New Roman for headings, system-ui for body. Checked a screenshot with font files blocked; the layout stays tidy.

## Verification actually run (this session)
- `npm ci`: succeeded. `npm run build` (tsc + vite): succeeded.
- `python3 qa/browser_test.py` (Playwright Chromium, headless): 37 of 37 checks passed, covering 43 routes at 360, 390, 768, 1024 and 1366 px with no horizontal overflow and zero console or page errors, plus the interactions listed above.
- Screenshots reviewed by eye: fallback-font home (390 px), Supplier Portal and (earlier) Super Admin at 1366 px. Not every screen was visually reviewed.
- Not tested: real mobile devices, Safari/Firefox, slow networks, screen readers.

## Remaining limitations
- Admin-style screens use one data-driven template; charts are CSS bars, not Recharts.
- No restaurant photography; imagery is CSS illustration.
- `npm audit` was not reviewed.
Phase 2 not started. Nothing deployed; GitHub untouched.
