import { createAuthClient } from 'better-auth/react'

// Same-origin in production. During local development, set VITE_API_BASE_URL to the Worker dev origin.
export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_BASE_URL || window.location.origin,
  fetchOptions: { credentials: 'include' },
})
