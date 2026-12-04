import type { ReactNode } from 'react'
/** Extension point for future providers (auth, tenant, data client). Intentionally pass-through in Phase 1. */
export function AppProviders({ children }: { children: ReactNode }) { return <>{children}</> }
