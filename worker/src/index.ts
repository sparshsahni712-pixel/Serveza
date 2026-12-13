import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { authSchema } from './auth-schema'
import { createAuth } from './auth'
import { withRestaurantPermission } from './authorization'
interface Env {
  HYPERDRIVE: { connectionString: string }
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
  APP_ORIGIN: string
}


function corsHeaders(origin: string, allowedOrigin: string) {
  if (origin !== allowedOrigin) return new Headers({ Vary: 'Origin' })
  return new Headers({
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Restaurant-Id',
    'Vary': 'Origin',
  })
}

function json(data: unknown, status = 200, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers)
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8')

  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders,
  })
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? ''
    const cors = corsHeaders(origin, env.APP_ORIGIN)
    if (request.method === 'OPTIONS') {
      if (origin !== env.APP_ORIGIN) return json({ error: 'Origin not allowed' }, 403)
      return new Response(null, { status: 204, headers: cors })
    }
    if (origin && origin !== env.APP_ORIGIN) return json({ error: 'Origin not allowed' }, 403)
    // State-changing browser requests must carry the exact configured Origin.
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) && origin !== env.APP_ORIGIN) {
      return json({ error: 'A valid Origin header is required' }, 403)
    }
const url = new URL(request.url)

if (url.pathname === '/api/health' && request.method === 'GET') {
  return json({
    ok: true,
    service: 'serveza-api',
    environment: 'preview'
  }, 200, cors)
}
    // Create database resources inside the request. Do not retain open connections at module scope in Workers.
        let sql: ReturnType<typeof postgres> | undefined

    try {
      sql = postgres(env.HYPERDRIVE.connectionString, {
        max: 5,
        idle_timeout: 5,
        connect_timeout: 10,
        fetch_types: false,
        prepare: true,
      })
    if (url.pathname === '/api/db-health' && request.method === 'GET') {
  await sql`SELECT 1 AS test`
  return json({
    ok: true,
    database: 'connected',
    environment: 'preview',
  }, 200, cors)
    }
      const db = drizzle(sql, { schema: authSchema })
      const auth = createAuth(env, db)
      

      
            if (url.pathname.startsWith('/api/auth/')) {
        if (url.pathname === '/api/auth/get-session') {
          return json({ ok: true, stage: 'auth-initialized' }, 200, cors)
        }

        const response = await auth.handler(request)
        const headers = new Headers(response.headers)
        cors.forEach((v, k) => headers.set(k, v))
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers
        })
            }, { status: response.status, statusText: response.statusText, headers })
      }
      
      
      if (url.pathname === '/api/tenant/me' && request.method === 'GET') {
        const session = await auth.api.getSession({ headers: request.headers })
        if (!session?.user) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''

        const result = await withRestaurantPermission(
          {
            sql,
            userId: session.user.id,
            restaurantId,
            permission: 'restaurant.view',
          },
          async (tx) => {
            const rows = await tx`
              select id, name
              from restaurants
              where id = ${restaurantId}::uuid
              limit 1
            `
            return rows[0] ?? null
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if (!result.value) {
          return json({ error: 'Restaurant not found' }, 404, cors)
        }

        return json({ restaurant: result.value }, 200, cors)
      }
      

      if (url.pathname === '/api/tenant/bootstrap' && request.method === 'POST') {
        const session = await auth.api.getSession({ headers: request.headers })
        if (!session?.user) return json({ error: 'Authentication required' }, 401, cors)
        const rawBody = await request.text()
        if (rawBody.length > 4096) return json({ error: 'Request body is too large' }, 413, cors)
        const body = await (async () => { try { return JSON.parse(rawBody) as unknown } catch { return null } })()
        if (!body || typeof body !== 'object') return json({ error: 'A valid JSON request body is required' }, 400, cors)
        const input = body as { restaurantName?: unknown; branchName?: unknown }
        const restaurantName = typeof input.restaurantName === 'string' ? input.restaurantName.trim() : ''
        const branchName = typeof input.branchName === 'string' ? input.branchName.trim() : 'Main Branch'
        if (restaurantName.length < 2 || restaurantName.length > 100) return json({ error: 'Restaurant name must be 2–100 characters' }, 400, cors)
        if (branchName.length < 2 || branchName.length > 100) return json({ error: 'Branch name must be 2–100 characters' }, 400, cors)

        const restaurantId = crypto.randomUUID()
        const branchId = crypto.randomUUID()
        const membershipId = crypto.randomUUID()
        const roleIds = { Owner: crypto.randomUUID(), Admin: crypto.randomUUID(), Manager: crypto.randomUUID(), Staff: crypto.randomUUID() }
        const slugBase = restaurantName.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'restaurant'
        const slug = `${slugBase}-${restaurantId.slice(0, 8)}`
        const permissions = ['restaurant.view','restaurant.manage','branch.view','branch.manage','member.view','member.manage','role.view','role.manage','invitation.manage','audit.view']
        await sql.begin(async tx => {
          await tx`select set_config('app.current_tenant_id', ${restaurantId}, true)`
          await tx`insert into restaurants (id, name, slug, timezone, currency, status) values (${restaurantId}::uuid, ${restaurantName}, ${slug}, 'Asia/Kolkata', 'INR', 'active')`
          await tx`insert into restaurant_memberships (id, restaurant_id, user_id, status, joined_at) values (${membershipId}::uuid, ${restaurantId}::uuid, ${session.user.id}, 'active', now())`
          await tx`insert into branches (id, restaurant_id, name, code, status) values (${branchId}::uuid, ${restaurantId}::uuid, ${branchName}, 'MAIN', 'active')`
          await tx`insert into branch_memberships (id, restaurant_id, branch_id, membership_id) values (${crypto.randomUUID()}::uuid, ${restaurantId}::uuid, ${branchId}::uuid, ${membershipId}::uuid)`
          for (const roleName of Object.keys(roleIds) as Array<keyof typeof roleIds>) {
            await tx`insert into roles (id, restaurant_id, name, description, is_system) values (${roleIds[roleName]}::uuid, ${restaurantId}::uuid, ${roleName}, ${roleName} || ' role', true)`
          }
          const grants: Record<string, string[]> = {
            Owner: permissions,
            Admin: permissions.filter(p => p !== 'audit.view'),
            Manager: ['restaurant.view','branch.view','member.view','invitation.manage'],
            Staff: ['restaurant.view','branch.view'],
          }
          for (const [roleName, keys] of Object.entries(grants)) {
            for (const permissionKey of keys) {
              await tx`insert into role_permissions (id, restaurant_id, role_id, permission_key) values (${crypto.randomUUID()}::uuid, ${restaurantId}::uuid, ${roleIds[roleName as keyof typeof roleIds]}::uuid, ${permissionKey})`
            }
          }
          await tx`insert into membership_roles (id, restaurant_id, membership_id, role_id) values (${crypto.randomUUID()}::uuid, ${restaurantId}::uuid, ${membershipId}::uuid, ${roleIds.Owner}::uuid)`
        })
        return json({ restaurantId, branchId, message: 'Restaurant workspace created' }, 201, cors)
      }
      return json({ error: 'Not found' }, 404, cors)
    } catch (error) {
      // Never return database details, SQL, cookies, or secrets to the browser.
      console.error('Serveza API request failed:', {
  name: error instanceof Error ? error.name : 'UnknownError',
  message: error instanceof Error ? error.message : 'Unknown failure',
})
      if (
  url.pathname === '/api/db-health' ||
  url.pathname.startsWith('/api/auth/')
) {
  const dbError = error as { code?: unknown; cause?: { code?: unknown } }
  const code =
    typeof dbError.code === 'string' ? dbError.code :
    typeof dbError.cause?.code === 'string' ? dbError.cause.code :
    'NO_DATABASE_ERROR_CODE'

  return json({
    ok: false,
    errorName: error instanceof Error ? error.name : 'UnknownError',
    errorCode: code,
  }, 500, cors)
}
return json({ error: 'Internal server error' }, 500, cors)
    } finally {
            if (sql) await sql.end({ timeout: 2 })
    }
  },
}
