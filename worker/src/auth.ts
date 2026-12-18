import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { authSchema } from './auth-schema'

type AuthEnvironment = {
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
  APP_ORIGIN: string
  RESEND_API_KEY: string
}
type Database = PostgresJsDatabase<typeof authSchema>

export function createAuth(env: AuthEnvironment, db: Database) {
  const secure = env.BETTER_AUTH_URL.startsWith('https://phase-2-rbac-serveza-api.sparshsahni712.workers.dev')
  return betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.APP_ORIGIN],
    emailAndPassword: { enabled: true, requireEmailVerification: false },
    logger: {
  level: 'debug',
  log: (level, message) =>
    console.log(`[Better Auth][${level}] ${message}`),
},
    advanced: {
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
      useSecureCookies: secure,
    },
    cookies: {
      defaultCookieAttributes: { sameSite: 'lax', httpOnly: true, secure },
    },
  })
}
