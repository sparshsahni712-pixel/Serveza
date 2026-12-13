
import { createAuthClient } from 'better-auth/react'

const isPreview = window.location.hostname ===
  'phase-2-rbac-serveza.sparshsahni712.workers.dev'

export const API_BASE_URL = isPreview
  ? 'https://phase-2-rbac-serveza-api.sparshsahni712.workers.dev'
  : import.meta.env.VITE_API_BASE_URL || window.location.origin

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
})
