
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

export function createAuth(
  env: AuthEnvironment,
  db: Database,
  ctx: ExecutionContext,
) {
  const secure = env.BETTER_AUTH_URL.startsWith(
    'https://phase-2-rbac-serveza-api.sparshsahni712.workers.dev',
  )

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: authSchema,
    }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.APP_ORIGIN],

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      revokeSessionsOnPasswordReset: true,

      sendResetPassword: async ({ user, url }) => {
        const delivery = fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Serveza <onboarding@resend.dev>',
            to: [user.email],
            subject: 'Reset your Serveza password',
            text: `Reset your password using this secure link: ${url}\n\nIf you did not request this, ignore this email.`,
          }),
        })
          .then((response) => {
            if (!response.ok) {
              console.error(
                '[Resend] Password reset email failed:',
                response.status,
              )
            }
          })
          .catch((error) => {
            console.error(
              '[Resend] Password reset email failed:',
              error instanceof Error ? error.name : 'UnknownError',
            )
          })

        ctx.waitUntil(delivery)
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Serveza <onboarding@resend.dev>',
            to: [user.email],
            subject: 'Verify your Serveza email',
            text: `Verify your email using this link: ${url}`,
          }),
        })

        if (!response.ok) {
          console.error('[Resend] Email failed:', response.status)
          throw new Error('Could not send verification email')
        }
      },
    },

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
      defaultCookieAttributes: {
        sameSite: 'lax',
        httpOnly: true,
        secure,
      },
    },
  })
}
