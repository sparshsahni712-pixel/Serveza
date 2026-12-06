import { defineConfig } from 'drizzle-kit'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required for Drizzle migration commands')
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/auth-schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL },
})
