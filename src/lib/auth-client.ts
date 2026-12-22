
import { createAuthClient } from 'better-auth/react'

const isProduction =
  window.location.hostname === 'serveza.sparshsahni712.workers.dev'

export const API_BASE_URL = isProduction
  ? (import.meta.env.VITE_API_BASE_URL ||
      'https://serveza-api.sparshsahni712.workers.dev')
  : 'https://phase-3-restaurant-operations-serveza-api.sparshsahni712.workers.dev'

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
})
