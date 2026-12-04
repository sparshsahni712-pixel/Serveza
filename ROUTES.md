# Routes
Marketing: `/`, `/features`, `/pricing`, `/about`, `/contact`, `/demo`, `*` (404)
Auth (visual only): `/login`, `/register`, `/forgot-password`
Demos: `/demo/admin[/:section]`, `/demo/super[/:section]`, `/demo/supplier[/:section]`, `/demo/customer`, `/demo/kitchen`, `/demo/waiter`
Section slugs come from `src/config/apps.ts`. Unknown sections show an error state.
