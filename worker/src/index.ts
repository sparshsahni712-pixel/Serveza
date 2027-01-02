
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
  RESEND_API_KEY: string
}

function corsHeaders(origin: string, allowedOrigin: string) {
  if (origin !== allowedOrigin) {
    return new Headers({ Vary: 'Origin' })
  }

  return new Headers({
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Restaurant-Id',
    Vary: 'Origin',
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
async fetch(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
    const origin = request.headers.get('Origin') ?? ''
    const cors = corsHeaders(origin, env.APP_ORIGIN)
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') {
      if (origin !== env.APP_ORIGIN) {
        return json({ error: 'Origin not allowed' }, 403)
      }
      return new Response(null, { status: 204, headers: cors })
    }

    if (origin && origin !== env.APP_ORIGIN) {
      return json({ error: 'Origin not allowed' }, 403)
    }

    if (
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) &&
      origin !== env.APP_ORIGIN
    ) {
      return json({ error: 'A valid Origin header is required' }, 403)
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: 'serveza-api',
        environment: 'preview',
      }, 200, cors)
    }

    let sql: ReturnType<typeof postgres> | undefined

    try {
      sql = postgres(env.HYPERDRIVE.connectionString, {
        max: 5,
        idle_timeout: 5,
        connect_timeout: 10,
        fetch_types: false,
        prepare: true,
      })

      // Keep a non-optional reference after successful initialization.
      const dbSql = sql



      const db = drizzle(dbSql, { schema: authSchema })
      const auth = createAuth(env, db, ctx)

      // Phase 3: Public restaurant menu API
      const publicMenuMatch = url.pathname.match(
        /^\/api\/public\/restaurants\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/menu$/i
      )

      if (publicMenuMatch) {
        if (request.method !== 'GET') {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const restaurantId = publicMenuMatch[1]

        const result = await dbSql.begin(async (tx) => {
          // Establish tenant context for FORCE RLS tables.
          await tx`
            select set_config(
              'app.current_tenant_id',
              ${restaurantId},
              true
            )
          `

          const restaurants = await tx`
            select id, name, slug, currency
            from restaurants
            where id = ${restaurantId}::uuid
              and status = 'active'
            limit 1
          `

          if (restaurants.length === 0) {
            return null
          }
          const taxSettingsRows = await tx`
  select tax_enabled, tax_rate, tax_inclusive
  from restaurant_tax_settings
  where restaurant_id = ${restaurantId}::uuid
  limit 1
`

const taxSettings = taxSettingsRows[0] ?? {
  tax_enabled: false,
  tax_rate: 0,
  tax_inclusive: false,
}

          const categories = await tx`
            select id, name, description, sort_order
            from menu_categories
            where restaurant_id = ${restaurantId}::uuid
              and is_active = true
            order by sort_order asc, name asc
          `

          const items = await tx`
            select
              id,
              category_id,
              name,
              description,
              price,
              image_url,
              preparation_time_minutes
            from menu_items
            where restaurant_id = ${restaurantId}::uuid
              and is_available = true
              and (
                category_id is null
                or category_id in (
                  select id
                  from menu_categories
                  where restaurant_id = ${restaurantId}::uuid
                    and is_active = true
                )
              )
            order by name asc
          `

          return {
            restaurant: restaurants[0],
            taxSettings,
            categories: categories.map((category) => ({
              ...category,
              items: items.filter(
                (item) => item.category_id === category.id
              ),
            })),
            uncategorizedItems: items.filter(
              (item) => item.category_id === null
            ),
          }
        })

        if (!result) {
          return json({ error: 'Restaurant not found' }, 404, cors)
        }

              const responseHeaders = new Headers(cors)
        responseHeaders.set('Cache-Control', 'no-store')

        return json(result, 200, responseHeaders)
      }
      // Phase 3: Public customer order tracking
const publicOrderTrackingMatch = url.pathname.match(
  /^\/api\/public\/restaurants\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/orders\/track\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i
)

if (publicOrderTrackingMatch) {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405, cors)
  }

  const restaurantId = publicOrderTrackingMatch[1]
  const trackingToken = publicOrderTrackingMatch[2]

  const result = await dbSql.begin(async (tx) => {
    await tx`
      select set_config(
        'app.current_tenant_id',
        ${restaurantId},
        true
      )
    `

    const orders = await tx`
      select
        order_number,
        status,
        updated_at
      from orders
      where restaurant_id = ${restaurantId}::uuid
        and tracking_token = ${trackingToken}::uuid
      limit 1
    `

    return orders[0] ?? null
  })

  const responseHeaders = new Headers(cors)
  responseHeaders.set('Cache-Control', 'no-store')

  if (!result) {
    return json(
      { error: 'Order not found' },
      404,
      responseHeaders
    )
  }

  return json(
    {
      success: true,
      order: result,
    },
    200,
    responseHeaders
  )
}

      // Phase 3: Public customer checkout and order creation
      const publicOrderMatch = url.pathname.match(
        /^\/api\/public\/restaurants\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/orders$/i
      )

      if (publicOrderMatch) {
        if (request.method !== 'POST') {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const restaurantId = publicOrderMatch[1]

                let body: Record<string, unknown>
        const maxBodyBytes = 16 * 1024

        const contentLength = Number(
          request.headers.get('content-length') ?? 0
        )

        if (contentLength > maxBodyBytes) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        try {
          const reader = request.body?.getReader()

          if (!reader) {
            return json({ error: 'Invalid JSON body' }, 400, cors)
          }

          const chunks: Uint8Array[] = []
          let totalBytes = 0

          while (true) {
            const { done, value } = await reader.read()

            if (done) break

            totalBytes += value.byteLength

            if (totalBytes > maxBodyBytes) {
              await reader.cancel().catch(() => undefined)
              return json(
                { error: 'Request body is too large' },
                413,
                cors
              )
            }

            chunks.push(value)
          }

          const bytes = new Uint8Array(totalBytes)
          let offset = 0

          for (const chunk of chunks) {
            bytes.set(chunk, offset)
            offset += chunk.byteLength
          }

          const parsed: unknown = JSON.parse(
            new TextDecoder().decode(bytes)
          )

          if (
            typeof parsed !== 'object' ||
            parsed === null ||
            Array.isArray(parsed)
          ) {
            return json({ error: 'Invalid JSON body' }, 400, cors)
          }

          body = parsed as Record<string, unknown>
        } catch {
          return json({ error: 'Invalid JSON body' }, 400, cors)
        }

        const customerName =
          typeof body.customerName === 'string'
            ? body.customerName.trim()
            : ''

        const customerPhone =
          typeof body.customerPhone === 'string'
            ? body.customerPhone.trim()
            : ''

        const deliveryAddress =
          typeof body.deliveryAddress === 'string'
            ? body.deliveryAddress.trim()
            : ''

        const notes =
          typeof body.notes === 'string'
            ? body.notes.trim()
            : ''
        const paymentMethod =
          typeof body.paymentMethod === 'string'
            ? body.paymentMethod
            : 'cash'

        if (!['cash', 'online'].includes(paymentMethod)) {
          return json({ error: 'Invalid payment method' }, 400, cors)
        }
        const orderTypeMap: Record<string, string> = {
          'Dine-in': 'dine_in',
          'Takeaway': 'takeaway',
          'Delivery': 'delivery',
        }

        const orderType =
          typeof body.orderType === 'string'
            ? orderTypeMap[body.orderType]
            : undefined

        const idempotencyKey =
          typeof body.idempotencyKey === 'string'
            ? body.idempotencyKey
            : ''

        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

        if (!customerName || customerName.length > 150) {
          return json({ error: 'Valid customer name is required' }, 400, cors)
        }

        if (!/^[6-9][0-9]{9}$/.test(customerPhone)) {
          return json({ error: 'Valid 10-digit Indian phone number is required' }, 400, cors)
        }

        if (!orderType) {
          return json({ error: 'Invalid order type' }, 400, cors)
        }

        if (orderType === 'delivery' && !deliveryAddress) {
          return json({ error: 'Delivery address is required' }, 400, cors)
        }

        if (deliveryAddress.length > 500 || notes.length > 1000) {
          return json({ error: 'Address or notes are too long' }, 400, cors)
        }

        if (!uuidPattern.test(idempotencyKey)) {
          return json({ error: 'Valid idempotency key is required' }, 400, cors)
        }

        if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
          return json({ error: 'Order must contain between 1 and 30 items' }, 400, cors)
        }

        const requestedItems: { menuItemId: string; quantity: number }[] = []

        for (const rawItem of body.items) {
          if (!rawItem || typeof rawItem !== 'object') {
            return json({ error: 'Invalid order item' }, 400, cors)
          }

          const item = rawItem as Record<string, unknown>
          const menuItemId =
            typeof item.menuItemId === 'string'
              ? item.menuItemId
              : ''
          const quantity = item.quantity

          if (
            !uuidPattern.test(menuItemId) ||
            !Number.isInteger(quantity) ||
            Number(quantity) < 1 ||
            Number(quantity) > 20
          ) {
            return json({ error: 'Invalid menu item or quantity' }, 400, cors)
          }

          requestedItems.push({
            menuItemId,
            quantity: Number(quantity),
          })
        }

        if (
          new Set(requestedItems.map((item) => item.menuItemId)).size !==
          requestedItems.length
        ) {
          return json({ error: 'Duplicate menu items are not allowed' }, 400, cors)
        }

        const result = await dbSql.begin(async (tx) => {
          await tx`
            select set_config(
              'app.current_tenant_id',
              ${restaurantId},
              true
            )
          `

          
          const findExistingOrder = async () => {
            const existing = await tx`
              select
                id,
                order_number,
                status,
                total_amount,
                tracking_token,
                updated_at,
                customer_name,
                customer_phone,
                delivery_address,
                notes,
                order_type,
                payment_method
              from orders
              where restaurant_id = ${restaurantId}::uuid
                and idempotency_key = ${idempotencyKey}::uuid
              limit 1
            `

            if (existing.length === 0) {
              return null
            }

            const savedOrder = existing[0]

            const savedItems = await tx`
              select menu_item_id, quantity
              from order_items
              where restaurant_id = ${restaurantId}::uuid
                and order_id = ${savedOrder.id}::uuid
            `

            const expectedAddress =
              orderType === 'delivery' ? deliveryAddress : null

            const expectedNotes = notes || null

            const sameDetails =
              savedOrder.customer_name === customerName &&
              savedOrder.customer_phone === customerPhone &&
              savedOrder.order_type === orderType &&
              savedOrder.payment_method === paymentMethod &&
              savedOrder.delivery_address === expectedAddress &&
              savedOrder.notes === expectedNotes &&
              savedItems.length === requestedItems.length &&
              requestedItems.every((requested) =>
                savedItems.some(
                  (saved) =>
                    String(saved.menu_item_id).toLowerCase() ===
                      requested.menuItemId.toLowerCase() &&
                    Number(saved.quantity) === requested.quantity
                )
              )

            if (!sameDetails) {
              return {
                error:
                  'Idempotency key was already used for a different order.',
                status: 409,
              }
            }

            return {
              order: {
                id: savedOrder.id,
                order_number: savedOrder.order_number,
                status: savedOrder.status,
                total_amount: savedOrder.total_amount,
                tracking_token: savedOrder.tracking_token,
                updated_at: savedOrder.updated_at,
              },
              alreadyCreated: true,
            }
          }

          const existingResult = await findExistingOrder()

          if (existingResult) {
            return existingResult
          }
          

          
          const restaurants = await tx`
            select id, currency
            from restaurants
            where id = ${restaurantId}::uuid
              and status = 'active'
            limit 1
          `

          if (restaurants.length === 0) {
            return { error: 'Restaurant not found', status: 404 }
          }

          const branches = await tx`
            select id
            from branches
            where restaurant_id = ${restaurantId}::uuid
              and status = 'active'
            order by created_at asc
            limit 1
          `

          if (branches.length === 0) {
            return { error: 'No active restaurant branch found', status: 409 }
          }

          const menuItemIds = requestedItems.map(
            (item) => item.menuItemId
          )

          const menuItems = await tx`
            select id, name, price
            from menu_items
            where restaurant_id = ${restaurantId}::uuid
              and id in ${dbSql(menuItemIds)}
              and is_available = true
              and (
                category_id is null
                or category_id in (
                  select id
                  from menu_categories
                  where restaurant_id = ${restaurantId}::uuid
                    and is_active = true
                )
              )
          `

          if (menuItems.length !== requestedItems.length) {
            return {
              error: 'One or more menu items are unavailable',
              status: 409,
            }
          }

                    const orderLines = requestedItems.map((requested) => {
            const menuItem = menuItems.find(
              (item) => item.id === requested.menuItemId
            )!

            const unitPricePaise = Math.round(
              Number(menuItem.price) * 100
            )

            const lineTotalPaise =
              unitPricePaise * requested.quantity

            return {
              menuItemId: requested.menuItemId,
              name: menuItem.name,
              quantity: requested.quantity,
              unitPrice: unitPricePaise / 100,
              lineTotal: lineTotalPaise / 100,
            }
          })

          let subtotalPaise = orderLines.reduce(
            (sum, item) =>
              sum + Math.round(item.lineTotal * 100),
            0
          )

          const taxSettingsRows = await tx`
            select tax_enabled, tax_rate, tax_inclusive
            from restaurant_tax_settings
            where restaurant_id = ${restaurantId}::uuid
            limit 1
          `

          const taxSettings = taxSettingsRows[0] ?? {
            tax_enabled: false,
            tax_rate: '0',
            tax_inclusive: false,
          }

          const taxEnabled = taxSettings.tax_enabled === true
          const configuredTaxRate = Number(taxSettings.tax_rate)

          const taxRate =
            taxEnabled &&
            Number.isFinite(configuredTaxRate) &&
            configuredTaxRate >= 0 &&
            configuredTaxRate <= 100
              ? configuredTaxRate
              : 0

          const taxInclusive =
            taxEnabled && taxSettings.tax_inclusive === true

          let taxAmountPaise = 0
          let totalAmountPaise = subtotalPaise

          if (taxEnabled && taxRate > 0) {
            if (taxInclusive) {
              const grossAmountPaise = subtotalPaise

              const netAmountPaise = Math.round(
                (grossAmountPaise * 100) / (100 + taxRate)
              )

              subtotalPaise = netAmountPaise
              taxAmountPaise =
                grossAmountPaise - netAmountPaise

              totalAmountPaise = grossAmountPaise
            } else {
              taxAmountPaise = Math.round(
                (subtotalPaise * taxRate) / 100
              )

              totalAmountPaise =
                subtotalPaise + taxAmountPaise
            }
          }

          const subtotal = subtotalPaise / 100
          const taxAmount = taxAmountPaise / 100
          const discountAmount = 0
          const totalAmount = totalAmountPaise / 100


          const orderNumber =
            `SZ-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`

          const insertedOrders = await tx`
            insert into orders (
              restaurant_id,
              branch_id,
              order_number,
              order_type,
              status,
              customer_name,
              customer_phone,
              delivery_address,
              notes,
              payment_method,
                            subtotal,
              tax_amount,
              discount_amount,
              total_amount,
              tax_enabled,
              tax_rate,
              tax_inclusive,
              idempotency_key
            )
            values (
              ${restaurantId}::uuid,
              ${branches[0].id}::uuid,
              ${orderNumber},
              ${orderType},
              'pending',
              ${customerName},
              ${customerPhone},
              ${orderType === 'delivery' ? deliveryAddress : null},
                            ${orderType === 'delivery' ? deliveryAddress : null},
              ${notes || null},
              ${paymentMethod},
              ${subtotal},
              ${taxAmount},
              ${discountAmount},
              ${totalAmount},
              ${taxEnabled},
              ${taxEnabled ? taxRate : 0},
              ${taxInclusive},
              ${idempotencyKey}::uuid
            )
            on conflict (restaurant_id, idempotency_key)
              where idempotency_key is not null
            do nothing
            returning id, order_number, status, total_amount, tracking_token, updated_at
          `

          
          if (insertedOrders.length === 0) {
            const duplicateResult = await findExistingOrder()

            if (duplicateResult) {
              return duplicateResult
            }

            return {
              error: 'Order creation failed after idempotency conflict.',
              status: 500,
            }
          }
          const order = insertedOrders[0]

          for (const item of orderLines) {
            await tx`
              insert into order_items (
                restaurant_id,
                order_id,
                menu_item_id,
                item_name,
                quantity,
                unit_price,
                line_total
              )
              values (
                ${restaurantId}::uuid,
                ${order.id}::uuid,
                ${item.menuItemId}::uuid,
                ${item.name},
                ${item.quantity},
                ${item.unitPrice},
                ${item.lineTotal}
              )
            `
          }

          return {
            order,
            alreadyCreated: false,
          }
        })

        if ('error' in result) {
          return json(
            { error: result.error },
            result.status,
            cors
          )
        }

        if (!result.order) {
          return json({ error: 'Order creation failed' }, 500, cors)
        }

        return json(
          {
            success: true,
            alreadyCreated: result.alreadyCreated,
            order: result.order,
            currency: 'INR',
          },
          result.alreadyCreated ? 200 : 201,
          cors
        )
      }
      

      if (url.pathname.startsWith('/api/auth/')) {
        const response = await auth.handler(request)
        const headers = new Headers(response.headers)

        cors.forEach((value, key) => headers.set(key, value))

        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        })
      }
      // Accept a restaurant invitation
      if (url.pathname === '/api/tenant/invitations/accept') {
        if (request.method !== 'POST') {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const UUID_PATTERN =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

        if (!UUID_PATTERN.test(restaurantId)) {
          return json({ error: 'Valid restaurant ID is required' }, 400, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const token = (body as { token?: unknown }).token

        if (
          typeof token !== 'string' ||
          !/^[0-9a-f]{64}$/i.test(token)
        ) {
          return json({ error: 'Valid invitation token is required' }, 400, cors)
        }

        // Read the authenticated user's canonical email and verification
        // status from Better Auth's user table, not from request data.
        const users = await dbSql`
          select email, email_verified
          from "user"
          where id = ${userId}
          limit 1
        `

        if (users.length === 0) {
          return json({ error: 'Authenticated user not found' }, 401, cors)
        }

        if (users[0].email_verified !== true) {
          return json({ error: 'Verify your email before accepting an invitation' }, 403, cors)
        }

        const userEmail = String(users[0].email).trim().toLowerCase()

        const digest = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(token),
        )

        const tokenHash = Array.from(new Uint8Array(digest))
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('')

        try {
          const result = await dbSql.begin(async (tx) => {
            // Establish tenant context before querying RLS-protected tables.
            await tx`
              select set_config(
                'app.current_tenant_id',
                ${restaurantId},
                true
              )
            `

            // Lock the invitation so it cannot be accepted concurrently.
            const invitations = await tx`
              select
                id,
                email,
                status,
                invited_by_user_id,
                expires_at,
                expires_at <= now() as is_expired
              from invitations
              where restaurant_id = ${restaurantId}::uuid
                and token_hash = ${tokenHash}
              limit 1
              for update
            `

            if (invitations.length === 0) {
              return { kind: 'not_found' as const }
            }

            const invitation = invitations[0]

            if (invitation.status !== 'pending') {
              return { kind: 'unavailable' as const }
            }

            if (invitation.is_expired === true) {
              await tx`
                update invitations
                set status = 'expired'
                where id = ${invitation.id}::uuid
                  and restaurant_id = ${restaurantId}::uuid
                  and status = 'pending'
              `

              return { kind: 'expired' as const }
            }

            if (
              String(invitation.email).trim().toLowerCase() !== userEmail
            ) {
              return { kind: 'email_mismatch' as const }
            }

            // The unique restaurant/user constraint also protects against
            // duplicate memberships.
            const existingMembership = await tx`
              select id
              from restaurant_memberships
              where restaurant_id = ${restaurantId}::uuid
                and user_id = ${userId}
              limit 1
            `

            if (existingMembership.length > 0) {
              return { kind: 'already_member' as const }
            }

            // Resolve Staff only within this exact restaurant.
            const staffRoles = await tx`
              select id
              from roles
              where restaurant_id = ${restaurantId}::uuid
                and lower(name) = 'staff'
                and is_system = true
              limit 1
            `

            if (staffRoles.length === 0) {
              return { kind: 'staff_role_missing' as const }
            }

            const membershipId = crypto.randomUUID()

            await tx`
              insert into restaurant_memberships (
                id,
                restaurant_id,
                user_id,
                status,
                joined_at
              )
              values (
                ${membershipId}::uuid,
                ${restaurantId}::uuid,
                ${userId},
                'active',
                now()
              )
            `

            await tx`
              insert into membership_roles (
                id,
                restaurant_id,
                membership_id,
                role_id,
                assigned_by_user_id
              )
              values (
                ${crypto.randomUUID()}::uuid,
                ${restaurantId}::uuid,
                ${membershipId}::uuid,
                ${staffRoles[0].id}::uuid,
                ${invitation.invited_by_user_id}
              )
            `

            const accepted = await tx`
              update invitations
              set
                status = 'accepted',
                accepted_by_user_id = ${userId}
              where id = ${invitation.id}::uuid
                and restaurant_id = ${restaurantId}::uuid
                and status = 'pending'
              returning id
            `

            if (accepted.length === 0) {
              throw new Error('Invitation acceptance could not be completed')
            }

            return {
              kind: 'accepted' as const,
              membershipId,
            }
          })

          if (result.kind === 'not_found') {
            return json({ error: 'Invitation not found' }, 404, cors)
          }

          if (result.kind === 'unavailable') {
            return json({ error: 'Invitation is no longer available' }, 410, cors)
          }

          if (result.kind === 'expired') {
            return json({ error: 'Invitation has expired' }, 410, cors)
          }

          if (result.kind === 'email_mismatch') {
            return json({ error: 'This invitation belongs to a different email address' }, 403, cors)
          }

          if (result.kind === 'already_member') {
            return json({ error: 'You are already a member of this restaurant' }, 409, cors)
          }

          if (result.kind === 'staff_role_missing') {
            return json({ error: 'Default Staff role is not configured for this restaurant' }, 409, cors)
          }

          return json({
            success: true,
            message: 'Invitation accepted successfully',
            membershipId: result.membershipId,
          }, 200, cors)
        } catch (error) {
          const dbError = error as {
            code?: string
            cause?: { code?: string }
          }

          const code = dbError.code ?? dbError.cause?.code

          if (code === '23505') {
            return json({
              error: 'A membership already exists or this invitation was already accepted',
            }, 409, cors)
          }

          throw error
        }
      }
      // Restaurant invitation APIs
      if (url.pathname === '/api/tenant/invitations') {
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        // List invitations
        if (request.method === 'GET') {
          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'invitation.manage',
            },
            async (tx) => {
              return await tx`
                select
                  id,
                  email,
                  status,
                  invited_by_user_id,
                  expires_at,
                  accepted_by_user_id,
                  created_at
                from invitations
                where restaurant_id = ${restaurantId}::uuid
                order by created_at desc
                limit 100
              `
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          return json({
            invitations: result.value,
            count: result.value.length,
          }, 200, cors)
        }

        // Create invitation
        if (request.method === 'POST') {
          const rawBody = await request.text()

          if (rawBody.length > 4096) {
            return json({ error: 'Request body is too large' }, 413, cors)
          }

          let body: unknown

          try {
            body = JSON.parse(rawBody)
          } catch {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          if (!body || typeof body !== 'object') {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          const rawEmail = (body as { email?: unknown }).email

          if (typeof rawEmail !== 'string') {
            return json({ error: 'Valid email is required' }, 400, cors)
          }

          const email = rawEmail.trim().toLowerCase()

          if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ) {
            return json({ error: 'Invalid email address' }, 400, cors)
          }

          // Generate a cryptographically random, one-time token.
          const randomBytes = crypto.getRandomValues(new Uint8Array(32))
          const token = Array.from(randomBytes)
            .map((byte) => byte.toString(16).padStart(2, '0'))
            .join('')

          const digest = await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(token),
          )

          const tokenHash = Array.from(new Uint8Array(digest))
            .map((byte) => byte.toString(16).padStart(2, '0'))
            .join('')

          const invitationId = crypto.randomUUID()

          try {
            const result = await withRestaurantPermission(
              {
                sql: dbSql,
                userId,
                restaurantId,
                permission: 'invitation.manage',
              },
              async (tx) => {
                const existing = await tx`
                  select id
                  from invitations
                  where restaurant_id = ${restaurantId}::uuid
                    and lower(trim(email)) = ${email}
                    and status = 'pending'
                  limit 1
                `

                if (existing.length > 0) {
                  return { duplicate: true as const }
                }

                const created = await tx`
                  insert into invitations (
                    id,
                    restaurant_id,
                    email,
                    token_hash,
                    invited_by_user_id,
                    status,
                    expires_at
                  )
                  values (
                    ${invitationId}::uuid,
                    ${restaurantId}::uuid,
                    ${email},
                    ${tokenHash},
                    ${userId},
                    'pending',
                    now() + interval '7 days'
                  )
                  returning id, email, status, expires_at, created_at
                `

                return {
                  duplicate: false as const,
                  invitation: created[0],
                }
              },
            )

            if (!result.ok) {
              return json({ error: result.error }, result.status, cors)
            }

            if (result.value.duplicate) {
              return json({
                error: 'A pending invitation already exists for this email',
              }, 409, cors)
            }

            return json({
              success: true,
              invitation: result.value.invitation,
              inviteToken: token,
              message: 'Copy this token securely. It will not be shown again.',
            }, 201, cors)
          } catch (error) {
            const dbError = error as {
              code?: string
              cause?: { code?: string }
            }

            const code = dbError.code ?? dbError.cause?.code

            if (code === '23505') {
              return json({
                error: 'A pending invitation already exists for this email',
              }, 409, cors)
            }

            throw error
          }
        }

        return json({ error: 'Method not allowed' }, 405, cors)
      }
      
      // Restaurant member listing API
      if (url.pathname === '/api/tenant/members') {
        if (request.method !== 'GET') {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'member.view',
          },
          async (tx) => {
            return await tx`
  select
    rm.id as membership_id,
    u.id as user_id,
    u.name,
    u.email,
    rm.status,
    rm.joined_at,
    coalesce(
      array_agg(distinct r.name)
        filter (where r.name is not null),
      ARRAY[]::text[]
    ) as roles,
    coalesce(
      json_agg(
        distinct jsonb_build_object(
          'id', b.id,
          'name', b.name,
          'code', b.code,
          'status', b.status
        )
      ) filter (where b.id is not null),
      '[]'::json
    ) as branches
  from restaurant_memberships rm
  inner join "user" u
    on u.id = rm.user_id
  left join membership_roles mr
    on mr.membership_id = rm.id
    and mr.restaurant_id = rm.restaurant_id
  left join roles r
    on r.id = mr.role_id
    and r.restaurant_id = mr.restaurant_id
  left join branch_memberships bm
    on bm.membership_id = rm.id
    and bm.restaurant_id = rm.restaurant_id
  left join branches b
    on b.id = bm.branch_id
    and b.restaurant_id = bm.restaurant_id
  where rm.restaurant_id = ${restaurantId}::uuid
  group by rm.id, u.id, u.name, u.email
  order by rm.joined_at asc
  limit 100
`
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        return json({
          members: result.value,
          count: result.value.length,
        }, 200, cors)
      }
      
      // Assign or remove a role from a restaurant member
      const memberRoleMatch = url.pathname.match(
        /^\/api\/tenant\/members\/([0-9a-f-]{36})\/roles$/i
      )

      if (memberRoleMatch) {
        if (!['POST', 'DELETE'].includes(request.method)) {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const membershipId = memberRoleMatch[1]
        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const UUID_PATTERN =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

        if (!UUID_PATTERN.test(membershipId)) {
          return json({ error: 'Invalid membership ID' }, 400, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object') {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const roleId = (body as { roleId?: unknown }).roleId

        if (
          typeof roleId !== 'string' ||
          !UUID_PATTERN.test(roleId)
        ) {
          return json({ error: 'Valid role ID is required' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'member.manage',
          },
          async (tx, actorMembershipId) => {
            if (membershipId === actorMembershipId) {
              return { error: 'You cannot change your own roles' as const }
            }

            const targetMember = await tx`
              select id
              from restaurant_memberships
              where id = ${membershipId}::uuid
                and restaurant_id = ${restaurantId}::uuid
                and status = 'active'
              limit 1
            `

            if (targetMember.length === 0) {
              return { error: 'Active member not found' as const }
            }

            const targetRole = await tx`
              select id, name
              from roles
              where id = ${roleId}::uuid
                and restaurant_id = ${restaurantId}::uuid
              limit 1
            `

            if (targetRole.length === 0) {
              return { error: 'Role not found in this restaurant' as const }
            }

            const actorPermissions = await tx`
              select distinct rp.permission_key
              from membership_roles mr
              inner join roles r
                on r.id = mr.role_id
                and r.restaurant_id = mr.restaurant_id
              inner join role_permissions rp
                on rp.role_id = r.id
                and rp.restaurant_id = r.restaurant_id
              where mr.restaurant_id = ${restaurantId}::uuid
                and mr.membership_id = ${actorMembershipId}::uuid
            `

            const targetPermissions = await tx`
              select permission_key
              from role_permissions
              where restaurant_id = ${restaurantId}::uuid
                and role_id = ${roleId}::uuid
            `

            const actorPermissionSet = new Set(
              actorPermissions.map(
                (item: { permission_key: string }) => item.permission_key
              )
            )

            const canManageRole = targetPermissions.every(
              (item: { permission_key: string }) =>
                actorPermissionSet.has(item.permission_key)
            )

            if (!canManageRole) {
              return {
                error: 'You cannot manage a role with higher permissions' as const,
              }
            }

            if (request.method === 'POST') {
              const assigned = await tx`
                insert into membership_roles
                  (id, restaurant_id, membership_id, role_id)
                values (
                  ${crypto.randomUUID()}::uuid,
                  ${restaurantId}::uuid,
                  ${membershipId}::uuid,
                  ${roleId}::uuid
                )
                on conflict (membership_id, role_id) do nothing
                returning id
              `

              return {
                action: 'assigned' as const,
                alreadyAssigned: assigned.length === 0,
                role: targetRole[0],
              }
            }

            const removed = await tx`
              delete from membership_roles
              where restaurant_id = ${restaurantId}::uuid
                and membership_id = ${membershipId}::uuid
                and role_id = ${roleId}::uuid
              returning id
            `

            return {
              action: 'removed' as const,
              notAssigned: removed.length === 0,
              role: targetRole[0],
            }
          }
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if ('error' in result.value) {
          return json({ error: result.value.error }, 403, cors)
        }

        return json({
          success: true,
          ...result.value,
        }, 200, cors)
      }
      
      // Assign or remove a branch from a restaurant member
      const memberBranchMatch = url.pathname.match(
        /^\/api\/tenant\/members\/([0-9a-f-]{36})\/branches$/i
      )

      if (memberBranchMatch) {
        if (!['POST', 'DELETE'].includes(request.method)) {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const membershipId = memberBranchMatch[1]
        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const UUID_PATTERN =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

        if (!UUID_PATTERN.test(membershipId)) {
          return json({ error: 'Invalid membership ID' }, 400, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object') {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const branchId = (body as { branchId?: unknown }).branchId

        if (
          typeof branchId !== 'string' ||
          !UUID_PATTERN.test(branchId)
        ) {
          return json({ error: 'Valid branch ID is required' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'member.manage',
          },
          async (tx) => {
            const targetMember = await tx`
              select id
              from restaurant_memberships
              where id = ${membershipId}::uuid
                and restaurant_id = ${restaurantId}::uuid
                and status = 'active'
              limit 1
            `

            if (targetMember.length === 0) {
              return { error: 'Active member not found' as const }
            }

            const targetBranch = await tx`
              select id, name, code, status
              from branches
              where id = ${branchId}::uuid
                and restaurant_id = ${restaurantId}::uuid
                and status = 'active'
              limit 1
            `

            if (targetBranch.length === 0) {
              return { error: 'Active branch not found' as const }
            }

            if (request.method === 'POST') {
              const assigned = await tx`
                insert into branch_memberships
                  (id, restaurant_id, branch_id, membership_id)
                values (
                  ${crypto.randomUUID()}::uuid,
                  ${restaurantId}::uuid,
                  ${branchId}::uuid,
                  ${membershipId}::uuid
                )
                on conflict do nothing
                returning id
              `

              return {
                action: 'assigned' as const,
                alreadyAssigned: assigned.length === 0,
                branch: targetBranch[0],
              }
            }

            const removed = await tx`
              delete from branch_memberships
              where restaurant_id = ${restaurantId}::uuid
                and branch_id = ${branchId}::uuid
                and membership_id = ${membershipId}::uuid
              returning id
            `

            return {
              action: 'removed' as const,
              notAssigned: removed.length === 0,
              branch: targetBranch[0],
            }
          }
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if ('error' in result.value) {
          return json({ error: result.value.error }, 404, cors)
        }

        return json({
          success: true,
          ...result.value,
        }, 200, cors)
      }
      
      
      // Create custom restaurant role API
      if (
        url.pathname === '/api/tenant/roles' &&
        request.method === 'POST'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 8192) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object') {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const input = body as {
          name?: unknown
          description?: unknown
          permissions?: unknown
        }

        const name =
          typeof input.name === 'string' ? input.name.trim() : ''

        const description =
          input.description === undefined || input.description === null
            ? ''
            : typeof input.description === 'string'
              ? input.description.trim()
              : undefined

        const allowedPermissions = [
          'restaurant.view',
          'restaurant.manage',
          'branch.view',
          'branch.manage',
          'member.view',
          'member.manage',
          'role.view',
          'role.manage',
          'invitation.manage',
          'audit.view',
        ]

        if (name.length < 2 || name.length > 80) {
          return json({ error: 'Role name must be 2–80 characters' }, 400, cors)
        }

        if (
          description === undefined ||
          description.length > 500
        ) {
          return json({ error: 'Description must be up to 500 characters' }, 400, cors)
        }

        if (
          ['owner', 'admin', 'manager', 'staff'].includes(name.toLowerCase())
        ) {
          return json({ error: 'This role name is reserved' }, 400, cors)
        }

        if (
          !Array.isArray(input.permissions) ||
          input.permissions.length === 0 ||
          input.permissions.length > allowedPermissions.length ||
          !input.permissions.every(
            (permission) =>
              typeof permission === 'string' &&
              allowedPermissions.includes(permission)
          ) ||
          new Set(input.permissions).size !== input.permissions.length
        ) {
          return json({ error: 'Invalid permissions list' }, 400, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const roleId = crypto.randomUUID()

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'role.manage',
          },
          async (tx) => {
            const duplicate = await tx`
              select id
              from roles
              where restaurant_id = ${restaurantId}::uuid
                and lower(name) = lower(${name})
              limit 1
            `

            if (duplicate.length > 0) {
              return { duplicate: true as const }
            }

            const created = await tx`
              insert into roles
                (id, restaurant_id, name, description, is_system)
              values
                (
                  ${roleId}::uuid,
                  ${restaurantId}::uuid,
                  ${name},
                  ${description},
                  false
                )
              returning id, name, description, is_system
            `

            for (const permission of input.permissions as string[]) {
              await tx`
                insert into role_permissions
                  (id, restaurant_id, role_id, permission_key)
                values
                  (
                    ${crypto.randomUUID()}::uuid,
                    ${restaurantId}::uuid,
                    ${roleId}::uuid,
                    ${permission}
                  )
              `
            }

            return {
              duplicate: false as const,
              role: created[0],
            }
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if (result.value.duplicate) {
          return json({ error: 'A role with this name already exists' }, 409, cors)
        }

        return json({
          success: true,
          role: result.value.role,
          permissions: input.permissions,
        }, 201, cors)
      }
      
      // Restaurant roles listing API
      if (url.pathname === '/api/tenant/roles') {
        if (request.method !== 'GET') {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'role.view',
          },
          async (tx) => {
            return await tx`
              select
                r.id,
                r.name,
                r.description,
                r.is_system,
                coalesce(
                  array_agg(distinct rp.permission_key)
                    filter (where rp.permission_key is not null),
                  ARRAY[]::text[]
                ) as permissions
              from roles r
              left join role_permissions rp
                on rp.role_id = r.id
                and rp.restaurant_id = r.restaurant_id
              where r.restaurant_id = ${restaurantId}::uuid
              group by r.id, r.name, r.description, r.is_system
              order by r.name asc
            `
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        return json({
          roles: result.value,
          count: result.value.length,
        }, 200, cors)
      }
      
      // Branch management APIs
      const branchRoute =
        url.pathname === '/api/tenant/branches' ||
        /^\/api\/tenant\/branches\/[0-9a-f-]+$/i.test(url.pathname)

      if (branchRoute) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        const isCollection = url.pathname === '/api/tenant/branches'

        if (request.method === 'GET' && isCollection) {
          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'branch.view',
            },
            async (tx) => {
              return await tx`
                select id, name, code, address, phone, status,
                       created_at, updated_at
                from branches
                where restaurant_id = ${restaurantId}::uuid
                order by created_at asc
              `
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          return json({ branches: result.value }, 200, cors)
        }

        if (request.method === 'POST' && isCollection) {
          const rawBody = await request.text()

          if (rawBody.length > 4096) {
            return json({ error: 'Request body is too large' }, 413, cors)
          }

          let body: unknown

          try {
            body = JSON.parse(rawBody)
          } catch {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          if (!body || typeof body !== 'object') {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          const input = body as {
            name?: unknown
            code?: unknown
            address?: unknown
            phone?: unknown
          }

          const name =
            typeof input.name === 'string' ? input.name.trim() : ''

          const code =
            typeof input.code === 'string'
              ? input.code.trim().toUpperCase()
              : ''

          const address =
            input.address === undefined || input.address === null
              ? null
              : typeof input.address === 'string'
                ? input.address.trim()
                : undefined

          const phone =
            input.phone === undefined || input.phone === null
              ? null
              : typeof input.phone === 'string'
                ? input.phone.trim()
                : undefined

          if (name.length < 2 || name.length > 100) {
            return json({ error: 'Branch name must be 2–100 characters' }, 400, cors)
          }

          if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
            return json({
              error: 'Branch code must be 2–20 characters using letters, numbers, _ or -',
            }, 400, cors)
          }

          if (address === undefined || (address && address.length > 500)) {
            return json({ error: 'Address must be a string up to 500 characters' }, 400, cors)
          }

          if (phone === undefined || (phone && phone.length > 30)) {
            return json({ error: 'Phone must be a string up to 30 characters' }, 400, cors)
          }

          const branchId = crypto.randomUUID()

          try {
            const result = await withRestaurantPermission(
              {
                sql: dbSql,
                userId,
                restaurantId,
                permission: 'branch.manage',
              },
              async (tx, membershipId) => {
                const duplicate = await tx`
                  select id
                  from branches
                  where restaurant_id = ${restaurantId}::uuid
                    and code = ${code}
                  limit 1
                `

                if (duplicate.length > 0) {
                  return { conflict: true as const }
                }

                const rows = await tx`
                  insert into branches
                    (id, restaurant_id, name, code, address, phone, status)
                  values
                    (${branchId}::uuid, ${restaurantId}::uuid,
                     ${name}, ${code}, ${address}, ${phone}, 'active')
                  returning id, name, code, address, phone, status,
                            created_at, updated_at
                `

                await tx`
                  insert into branch_memberships
                    (id, restaurant_id, branch_id, membership_id)
                  values
                    (${crypto.randomUUID()}::uuid,
                     ${restaurantId}::uuid,
                     ${branchId}::uuid,
                     ${membershipId}::uuid)
                `

                return { conflict: false as const, branch: rows[0] }
              },
            )

            if (!result.ok) {
              return json({ error: result.error }, result.status, cors)
            }

            if (result.value.conflict) {
              return json({ error: 'Branch code already exists' }, 409, cors)
            }

            return json({ branch: result.value.branch }, 201, cors)
          } catch (error) {
            const dbError = error as { code?: string }

            if (dbError.code === '23505') {
              return json({ error: 'Branch code already exists' }, 409, cors)
            }

            throw error
          }
        }

        const branchMatch = url.pathname.match(
          /^\/api\/tenant\/branches\/([0-9a-f-]+)$/i,
        )

        if (
          branchMatch &&
          request.method === 'PATCH'
        ) {
          const branchId = branchMatch[1]

          const rawBody = await request.text()

          if (rawBody.length > 4096) {
            return json({ error: 'Request body is too large' }, 413, cors)
          }

          let body: unknown

          try {
            body = JSON.parse(rawBody)
          } catch {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          if (!body || typeof body !== 'object') {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          const input = body as {
            name?: unknown
            code?: unknown
            address?: unknown
            phone?: unknown
            status?: unknown
          }

          const has = (key: string) =>
            Object.prototype.hasOwnProperty.call(input, key)

          if (
            !has('name') &&
            !has('code') &&
            !has('address') &&
            !has('phone') &&
            !has('status')
          ) {
            return json({ error: 'At least one field is required' }, 400, cors)
          }

          const name = has('name')
            ? typeof input.name === 'string' ? input.name.trim() : ''
            : undefined

          const code = has('code')
            ? typeof input.code === 'string'
              ? input.code.trim().toUpperCase()
              : ''
            : undefined

          const address = has('address')
            ? input.address === null
              ? null
              : typeof input.address === 'string'
                ? input.address.trim()
                : undefined
            : undefined

          const phone = has('phone')
            ? input.phone === null
              ? null
              : typeof input.phone === 'string'
                ? input.phone.trim()
                : undefined
            : undefined

          const status = has('status') ? input.status : undefined

          if (name !== undefined && (name.length < 2 || name.length > 100)) {
            return json({ error: 'Branch name must be 2–100 characters' }, 400, cors)
          }

          if (code !== undefined && !/^[A-Z0-9_-]{2,20}$/.test(code)) {
            return json({ error: 'Invalid branch code' }, 400, cors)
          }

          if (has('address') && (address === undefined || (address && address.length > 500))) {
            return json({ error: 'Invalid address' }, 400, cors)
          }

          if (has('phone') && (phone === undefined || (phone && phone.length > 30))) {
            return json({ error: 'Invalid phone' }, 400, cors)
          }

          if (
            status !== undefined &&
            status !== 'active' &&
            status !== 'inactive'
          ) {
            return json({ error: 'Status must be active or inactive' }, 400, cors)
          }

          try {
            const result = await withRestaurantPermission(
              {
                sql: dbSql,
                userId,
                restaurantId,
                permission: 'branch.manage',
              },
              async (tx) => {
                const existing = await tx`
                  select id
                  from branches
                  where id = ${branchId}::uuid
                    and restaurant_id = ${restaurantId}::uuid
                  limit 1
                `

                if (existing.length === 0) {
                  return { notFound: true as const }
                }

                if (code !== undefined) {
                  const duplicate = await tx`
                    select id
                    from branches
                    where restaurant_id = ${restaurantId}::uuid
                      and code = ${code}
                      and id <> ${branchId}::uuid
                    limit 1
                  `

                  if (duplicate.length > 0) {
                    return { conflict: true as const }
                  }
                }

                const rows = await tx`
                  update branches
                  set
                    name = coalesce(${name ?? null}, name),
                    code = coalesce(${code ?? null}, code),
                    address = case
                      when ${has('address')} then ${address ?? null}
                      else address
                    end,
                    phone = case
                      when ${has('phone')} then ${phone ?? null}
                      else phone
                    end,
                    status = coalesce(${status ?? null}, status),
                    updated_at = now()
                  where id = ${branchId}::uuid
                    and restaurant_id = ${restaurantId}::uuid
                  returning id, name, code, address, phone, status,
                            created_at, updated_at
                `

                return { notFound: false as const, conflict: false as const, branch: rows[0] }
              },
            )

            if (!result.ok) {
              return json({ error: result.error }, result.status, cors)
            }

            if (result.value.notFound) {
              return json({ error: 'Branch not found' }, 404, cors)
            }

            if (result.value.conflict) {
              return json({ error: 'Branch code already exists' }, 409, cors)
            }

            return json({ branch: result.value.branch }, 200, cors)
          } catch (error) {
            const dbError = error as { code?: string }

            if (dbError.code === '23505') {
              return json({ error: 'Branch code already exists' }, 409, cors)
            }

            throw error
          }
        }

        return json({ error: 'Method not allowed' }, 405, cors)
      }
            // Phase 3: Restaurant Tax Settings API
      if (url.pathname === '/api/tenant/tax-settings') {
        if (!['GET', 'PATCH'].includes(request.method)) {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        // Read current tax settings.
        if (request.method === 'GET') {
          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'restaurant.manage',
            },
            async (tx) => {
              const rows = await tx`
                select
                  tax_enabled,
                  tax_rate,
                  tax_inclusive,
                  updated_at
                from restaurant_tax_settings
                where restaurant_id = ${restaurantId}::uuid
                limit 1
              `

              return rows[0] ?? {
                tax_enabled: false,
                tax_rate: '0.00',
                tax_inclusive: false,
                updated_at: null,
              }
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          return json({
            settings: result.value,
          }, 200, cors)
        }

        // Update tax settings.
        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const input = body as {
          taxEnabled?: unknown
          taxRate?: unknown
          taxInclusive?: unknown
        }

        if (typeof input.taxEnabled !== 'boolean') {
          return json({ error: 'taxEnabled must be true or false' }, 400, cors)
        }

        if (
          typeof input.taxRate !== 'number' ||
          !Number.isFinite(input.taxRate) ||
          input.taxRate < 0 ||
          input.taxRate > 100 ||
          Math.round(input.taxRate * 100) !== input.taxRate * 100
        ) {
          return json({
            error: 'Tax rate must be between 0 and 100 with at most 2 decimal places',
          }, 400, cors)
        }

        if (typeof input.taxInclusive !== 'boolean') {
          return json({ error: 'taxInclusive must be true or false' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'restaurant.manage',
          },
          async (tx) => {
            const rows = await tx`
              insert into restaurant_tax_settings (
                restaurant_id,
                tax_enabled,
                tax_rate,
                tax_inclusive,
                updated_at
              )
              values (
                ${restaurantId}::uuid,
                ${input.taxEnabled},
                ${input.taxRate},
                ${input.taxInclusive},
                now()
              )
              on conflict (restaurant_id)
              do update set
                tax_enabled = excluded.tax_enabled,
                tax_rate = excluded.tax_rate,
                tax_inclusive = excluded.tax_inclusive,
                updated_at = now()
              returning
                tax_enabled,
                tax_rate,
                tax_inclusive,
                updated_at
            `

            return rows[0]
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        return json({
          success: true,
          settings: result.value,
        }, 200, cors)
      }
      // Phase 3: Menu Categories API
      if (url.pathname === '/api/tenant/menu/categories') {
        if (!['GET', 'POST'].includes(request.method)) {
          return json({ error: 'Method not allowed' }, 405, cors)
        }

        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId =
          request.headers.get('X-Restaurant-Id') ?? ''

        // List menu categories
        if (request.method === 'GET') {
          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'menu.view',
            },
            async (tx) => {
              return await tx`
                select
                  id,
                  name,
                  description,
                  sort_order,
                  is_active,
                  created_at,
                  updated_at
                from menu_categories
                where restaurant_id = ${restaurantId}::uuid
                order by sort_order asc, name asc
              `
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          return json({
            categories: result.value,
            count: result.value.length,
          }, 200, cors)
        }

        // Create a menu category
        if (request.method === 'POST') {
          const rawBody = await request.text()

          if (rawBody.length > 4096) {
            return json({ error: 'Request body is too large' }, 413, cors)
          }

          let body: unknown

          try {
            body = JSON.parse(rawBody)
          } catch {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          if (!body || typeof body !== 'object' || Array.isArray(body)) {
            return json({ error: 'Valid JSON is required' }, 400, cors)
          }

          const input = body as {
            name?: unknown
            description?: unknown
            sortOrder?: unknown
          }

          const name =
            typeof input.name === 'string' ? input.name.trim() : ''

          const description =
            input.description === undefined || input.description === null
              ? null
              : typeof input.description === 'string'
                ? input.description.trim()
                : undefined

          const sortOrder =
            input.sortOrder === undefined ? 0 : input.sortOrder

          if (name.length < 2 || name.length > 100) {
            return json({
              error: 'Category name must be 2–100 characters',
            }, 400, cors)
          }

          if (
            description === undefined ||
            (description !== null && description.length > 1000)
          ) {
            return json({
              error: 'Description must be a string up to 1000 characters',
            }, 400, cors)
          }

          if (
            typeof sortOrder !== 'number' ||
            !Number.isInteger(sortOrder) ||
            sortOrder < 0 ||
            sortOrder > 100000
          ) {
            return json({
              error: 'Sort order must be an integer between 0 and 100000',
            }, 400, cors)
          }

          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'menu.manage',
            },
            async (tx) => {
              const rows = await tx`
                insert into menu_categories (
                  restaurant_id,
                  name,
                  description,
                  sort_order
                )
                values (
                  ${restaurantId}::uuid,
                  ${name},
                  ${description},
                  ${sortOrder}
                )
                on conflict (restaurant_id, name) do nothing
                returning
                  id,
                  name,
                  description,
                  sort_order,
                  is_active,
                  created_at,
                  updated_at
              `

              return rows[0] ?? null
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          if (!result.value) {
            return json({
              error: 'A category with this name already exists',
            }, 409, cors)
          }

          return json({
            success: true,
            category: result.value,
          }, 201, cors)
        }
      }
      
      // PATCH /api/tenant/menu/categories/:categoryId
      if (
        url.pathname.startsWith('/api/tenant/menu/categories/') &&
        request.method === 'PATCH'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })
        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const categoryId = url.pathname.split('/').pop() ?? ''

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)) {
          return json({ error: 'Invalid category ID' }, 400, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'A valid JSON request body is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'A valid JSON request body is required' }, 400, cors)
        }

        const input = body as {
          name?: unknown
          description?: unknown
          sortOrder?: unknown
          isActive?: unknown
        }

        const has = (key: string) =>
          Object.prototype.hasOwnProperty.call(input, key)

        const name = has('name') && typeof input.name === 'string'
          ? input.name.trim()
          : undefined

        const description = input.description === null
          ? null
          : typeof input.description === 'string'
            ? input.description.trim()
            : undefined

        const sortOrder = input.sortOrder
        const isActive = input.isActive

        if (has('name') && (!name || name.length < 2 || name.length > 100)) {
          return json({ error: 'Category name must be 2–100 characters' }, 400, cors)
        }

        if (has('description') &&
          (description === undefined || (description !== null && description.length > 1000))) {
          return json({ error: 'Invalid description' }, 400, cors)
        }

        if (has('sortOrder') &&
          (!Number.isInteger(sortOrder) || (sortOrder as number) < 0 || (sortOrder as number) > 100000)) {
          return json({ error: 'Invalid sort order' }, 400, cors)
        }

        if (has('isActive') && typeof isActive !== 'boolean') {
          return json({ error: 'isActive must be true or false' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'menu.manage',
          },
          async (tx) => {
            const rows = await tx`
              update menu_categories
              set
                name = coalesce(${name ?? null}, name),
                description = case
                  when ${has('description')} then ${description ?? null}
                  else description
                end,
                sort_order = coalesce(${sortOrder ?? null}, sort_order),
                is_active = coalesce(${isActive ?? null}, is_active),
                updated_at = now()
              where id = ${categoryId}::uuid
                and restaurant_id = ${restaurantId}::uuid
              returning id, name, description, sort_order, is_active,
                        created_at, updated_at
            `

            return rows[0] ?? null
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if (!result.value) {
          return json({ error: 'Category not found' }, 404, cors)
        }

        return json({ category: result.value }, 200, cors)
      }

      // DELETE /api/tenant/menu/categories/:categoryId
      if (
        url.pathname.startsWith('/api/tenant/menu/categories/') &&
        request.method === 'DELETE'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })
        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const categoryId = url.pathname.split('/').pop() ?? ''

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)) {
          return json({ error: 'Invalid category ID' }, 400, cors)
        }

        try {
          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'menu.manage',
            },
            async (tx) => {
              const rows = await tx`
                delete from menu_categories
                where id = ${categoryId}::uuid
                  and restaurant_id = ${restaurantId}::uuid
                returning id
              `

              return rows[0] ?? null
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          if (!result.value) {
            return json({ error: 'Category not found' }, 404, cors)
          }

          return json({ success: true, deletedCategoryId: result.value.id }, 200, cors)
        } catch (error) {
          const dbError = error as { code?: string }

          if (dbError.code === '23503') {
            return json(
              { error: 'Cannot delete a category that still contains menu items' },
              409,
              cors,
            )
          }

          throw error
        }
      }
      
      // GET /api/tenant/menu/items
      if (
        url.pathname === '/api/tenant/menu/items' &&
        request.method === 'GET'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })
        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const categoryId = url.searchParams.get('categoryId')
        const search = (url.searchParams.get('search') ?? '').trim()

        if (search.length > 100) {
          return json({ error: 'Search must be 100 characters or less' }, 400, cors)
        }

        if (
          categoryId &&
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)
        ) {
          return json({ error: 'Invalid category ID' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'menu.view',
          },
          async (tx) => {
            return await tx`
              select
                mi.id,
                mi.category_id,
                mc.name as category_name,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                mi.is_available,
                mi.preparation_time_minutes,
                mi.created_at,
                mi.updated_at
              from menu_items mi
              left join menu_categories mc
                on mc.id = mi.category_id
                and mc.restaurant_id = mi.restaurant_id
              where mi.restaurant_id = ${restaurantId}::uuid
                and (${categoryId}::uuid is null or mi.category_id = ${categoryId}::uuid)
                and (
                  ${search} = ''
                  or mi.name ilike ${'%' + search + '%'}
                )
              order by mi.created_at desc
              limit 200
            `
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        return json({ items: result.value }, 200, cors)
      }

      // POST /api/tenant/menu/items
      if (
        url.pathname === '/api/tenant/menu/items' &&
        request.method === 'POST'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })
        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const input = body as {
          categoryId?: unknown
          name?: unknown
          description?: unknown
          price?: unknown
          imageUrl?: unknown
          isAvailable?: unknown
          preparationTimeMinutes?: unknown
        }

        const name = typeof input.name === 'string' ? input.name.trim() : ''
        const description = input.description === undefined || input.description === null
          ? null
          : typeof input.description === 'string'
            ? input.description.trim()
            : undefined

        const categoryId = input.categoryId === undefined || input.categoryId === null || input.categoryId === ''
          ? null
          : input.categoryId

        const imageUrl = input.imageUrl === undefined || input.imageUrl === null || input.imageUrl === ''
          ? null
          : input.imageUrl

        const price = input.price
        const preparationTime = input.preparationTimeMinutes
        const isAvailable = input.isAvailable === undefined ? true : input.isAvailable

        if (name.length < 2 || name.length > 150) {
          return json({ error: 'Item name must be 2–150 characters' }, 400, cors)
        }

        if (
          description === undefined ||
          (description !== null && description.length > 2000)
        ) {
          return json({ error: 'Invalid description' }, 400, cors)
        }

        if (
          typeof price !== 'number' ||
          !Number.isFinite(price) ||
          price < 0 ||
          !/^\d{1,10}(\.\d{1,2})?$/.test(String(price))
        ) {
          return json({ error: 'Price must be a non-negative amount with up to 2 decimal places' }, 400, cors)
        }

        if (
          categoryId !== null &&
          (typeof categoryId !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId))
        ) {
          return json({ error: 'Invalid category ID' }, 400, cors)
        }

        if (
          imageUrl !== null &&
          (typeof imageUrl !== 'string' ||
            imageUrl.length > 2048 ||
            !/^https:\/\//i.test(imageUrl))
        ) {
          return json({ error: 'Image URL must be a valid HTTPS URL' }, 400, cors)
        }

        if (
          preparationTime !== undefined &&
          preparationTime !== null &&
          (!Number.isInteger(preparationTime) ||
            (preparationTime as number) < 0 ||
            (preparationTime as number) > 1440)
        ) {
          return json({ error: 'Preparation time must be between 0 and 1440 minutes' }, 400, cors)
        }

        if (typeof isAvailable !== 'boolean') {
          return json({ error: 'isAvailable must be true or false' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'menu.manage',
          },
          async (tx) => {
            const rows = await tx`
              insert into menu_items (
                restaurant_id,
                category_id,
                name,
                description,
                price,
                image_url,
                is_available,
                preparation_time_minutes
              )
              values (
                ${restaurantId}::uuid,
                ${categoryId}::uuid,
                ${name},
                ${description},
                ${price},
                ${imageUrl},
                ${isAvailable},
                ${preparationTime ?? null}
              )
              returning
                id,
                category_id,
                name,
                description,
                price,
                image_url,
                is_available,
                preparation_time_minutes,
                created_at,
                updated_at
            `

            return rows[0]
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        return json({ item: result.value }, 201, cors)
      }
      
      // PATCH /api/tenant/menu/items/:itemId
      if (
        url.pathname.startsWith('/api/tenant/menu/items/') &&
        request.method === 'PATCH'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })
        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const itemId = url.pathname.split('/').pop() ?? ''

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(itemId)) {
          return json({ error: 'Invalid item ID' }, 400, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const input = body as {
          categoryId?: unknown
          name?: unknown
          description?: unknown
          price?: unknown
          imageUrl?: unknown
          isAvailable?: unknown
          preparationTimeMinutes?: unknown
        }

        const has = (key: string) =>
          Object.prototype.hasOwnProperty.call(input, key)

        if (!Object.keys(input).length) {
          return json({ error: 'At least one field is required' }, 400, cors)
        }

        const name = input.name === undefined
          ? undefined
          : typeof input.name === 'string'
            ? input.name.trim()
            : null

        const description = input.description === undefined
          ? undefined
          : input.description === null
            ? null
            : typeof input.description === 'string'
              ? input.description.trim()
              : undefined

        const categoryId = input.categoryId === undefined
          ? undefined
          : input.categoryId === null || input.categoryId === ''
            ? null
            : input.categoryId

        const imageUrl = input.imageUrl === undefined
          ? undefined
          : input.imageUrl === null || input.imageUrl === ''
            ? null
            : input.imageUrl

        const price = input.price
        const preparationTime = input.preparationTimeMinutes
        const isAvailable = input.isAvailable

        if (has('name') && (!name || name.length < 2 || name.length > 150)) {
          return json({ error: 'Item name must be 2–150 characters' }, 400, cors)
        }

        if (
          has('description') &&
          (description === undefined ||
            (description !== null && description.length > 2000))
        ) {
          return json({ error: 'Invalid description' }, 400, cors)
        }

        if (
          has('categoryId') &&
          categoryId !== null &&
          (typeof categoryId !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId))
        ) {
          return json({ error: 'Invalid category ID' }, 400, cors)
        }

        if (
          has('price') &&
          (typeof price !== 'number' ||
            !Number.isFinite(price) ||
            price < 0 ||
            !/^\d{1,10}(\.\d{1,2})?$/.test(String(price)))
        ) {
          return json({ error: 'Invalid price' }, 400, cors)
        }

        if (
          has('imageUrl') &&
          imageUrl !== null &&
          (typeof imageUrl !== 'string' ||
            imageUrl.length > 2048 ||
            !/^https:\/\//i.test(imageUrl))
        ) {
          return json({ error: 'Image URL must be HTTPS' }, 400, cors)
        }

        if (
          has('preparationTimeMinutes') &&
          preparationTime !== null &&
          (!Number.isInteger(preparationTime) ||
            (preparationTime as number) < 0 ||
            (preparationTime as number) > 1440)
        ) {
          return json({ error: 'Preparation time must be between 0 and 1440 minutes' }, 400, cors)
        }

        if (has('isAvailable') && typeof isAvailable !== 'boolean') {
          return json({ error: 'isAvailable must be true or false' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'menu.manage',
          },
          async (tx) => {
            const rows = await tx`
              update menu_items
              set
                category_id = case when ${has('categoryId')}
                  then ${categoryId === undefined ? null : categoryId}::uuid
                  else category_id end,
                name = coalesce(${name ?? null}, name),
                description = case when ${has('description')}
                  then ${description ?? null}
                  else description end,
                price = coalesce(${has('price') ? price as number : null}, price),
                image_url = case when ${has('imageUrl')}
                  then ${imageUrl ?? null}
                  else image_url end,
                is_available = coalesce(${has('isAvailable') ? isAvailable as boolean : null}, is_available),
                preparation_time_minutes = case
                  when ${has('preparationTimeMinutes')}
                  then ${preparationTime ?? null}
                  else preparation_time_minutes
                end,
                updated_at = now()
              where id = ${itemId}::uuid
                and restaurant_id = ${restaurantId}::uuid
              returning
                id, category_id, name, description, price, image_url,
                is_available, preparation_time_minutes, created_at, updated_at
            `

            return rows[0] ?? null
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if (!result.value) {
          return json({ error: 'Menu item not found' }, 404, cors)
        }

        return json({ item: result.value }, 200, cors)
      }

      // DELETE /api/tenant/menu/items/:itemId
      if (
        url.pathname.startsWith('/api/tenant/menu/items/') &&
        request.method === 'DELETE'
      ) {
        const session = await auth.api.getSession({
          headers: request.headers,
        })
        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const itemId = url.pathname.split('/').pop() ?? ''

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(itemId)) {
          return json({ error: 'Invalid item ID' }, 400, cors)
        }

        try {
          const result = await withRestaurantPermission(
            {
              sql: dbSql,
              userId,
              restaurantId,
              permission: 'menu.manage',
            },
            async (tx) => {
              const rows = await tx`
                delete from menu_items
                where id = ${itemId}::uuid
                  and restaurant_id = ${restaurantId}::uuid
                returning id
              `

              return rows[0] ?? null
            },
          )

          if (!result.ok) {
            return json({ error: result.error }, result.status, cors)
          }

          if (!result.value) {
            return json({ error: 'Menu item not found' }, 404, cors)
          }

          return json({
            success: true,
            deletedItemId: result.value.id,
          }, 200, cors)
        } catch (error) {
          const dbError = error as { code?: string }

          if (dbError.code === '23503') {
            return json({
              error: 'This menu item is already used in an order and cannot be deleted.',
            }, 409, cors)
          }

          throw error
        }
      }
      
      // GET /api/tenant/orders
      if (url.pathname === '/api/tenant/orders' && request.method === 'GET') {
        const session = await auth.api.getSession({
  headers: request.headers,
})
const userId = session?.user?.id

if (!userId) {
  return json({ error: 'Unauthorized' }, 401, cors)
}
        if (!userId) {
          return json({ error: 'Unauthorized' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id')
        const branchId = url.searchParams.get('branchId')
        const status = url.searchParams.get('status')
        const orderType = url.searchParams.get('orderType')

        const validStatuses = [
          'pending',
          'confirmed',
          'preparing',
          'ready',
          'served',
          'completed',
          'cancelled',
        ]

        const validOrderTypes = ['dine_in', 'takeaway', 'delivery']

        if (!restaurantId || !branchId) {
          return json(
            { error: 'Restaurant ID and branch ID are required' },
            400,
            cors,
          )
        }

        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

        if (!uuidPattern.test(restaurantId) || !uuidPattern.test(branchId)) {
          return json({ error: 'Invalid restaurant or branch ID' }, 400, cors)
        }

        if (status && !validStatuses.includes(status)) {
          return json({ error: 'Invalid order status' }, 400, cors)
        }

        if (orderType && !validOrderTypes.includes(orderType)) {
          return json({ error: 'Invalid order type' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            branchId,
            permission: 'order.view',
          },
          async (tx) => {
            const rows = await tx`
              SELECT
                o.id,
                o.order_number,
                o.order_type,
                o.status,
                o.customer_name,
                o.customer_phone,
                o.subtotal,
                o.tax_amount,
                o.discount_amount,
                o.total_amount,
                o.notes,
                o.created_at,
                o.updated_at,
                COUNT(oi.id)::int AS item_count
              FROM orders o
              LEFT JOIN order_items oi
                ON oi.order_id = o.id
                AND oi.restaurant_id = o.restaurant_id
                
              WHERE o.restaurant_id = ${restaurantId}::uuid
                AND o.branch_id = ${branchId}::uuid
                AND (${status ?? null}::text IS NULL OR o.status = ${status ?? null})
                AND (${orderType ?? null}::text IS NULL OR o.order_type = ${orderType ?? null})
              GROUP BY o.id
              ORDER BY o.created_at DESC
              LIMIT 100
            `

            return rows
          },
        )

        if (!result.ok) {
          return json(
            { error: result.error },
            result.status,
            cors,
          )
        }

        return json({ orders: result.value }, 200, cors)
      }
      
      // PATCH /api/tenant/orders/:orderId/status
      const orderStatusMatch = url.pathname.match(
        /^\/api\/tenant\/orders\/([0-9a-f-]{36})\/status$/i
      )

      if (orderStatusMatch && request.method === 'PATCH') {
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const branchId = url.searchParams.get('branchId') ?? ''
        const orderId = orderStatusMatch[1]

        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

        if (
          !uuidPattern.test(restaurantId) ||
          !uuidPattern.test(branchId) ||
          !uuidPattern.test(orderId)
        ) {
          return json({ error: 'Invalid restaurant, branch or order ID' }, 400, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'Valid JSON is required' }, 400, cors)
        }

        const nextStatus = (body as { status?: unknown }).status

        const transitions: Record<string, string[]> = {
          pending: ['confirmed', 'cancelled'],
          confirmed: ['preparing', 'cancelled'],
          preparing: ['ready', 'cancelled'],
          ready: ['served', 'cancelled'],
          served: ['completed'],
          completed: [],
          cancelled: [],
        }

        if (
          typeof nextStatus !== 'string' ||
          !Object.prototype.hasOwnProperty.call(transitions, nextStatus)
        ) {
          return json({ error: 'Invalid order status' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            branchId,
            permission: 'order.manage',
          },
          async (tx) => {
            const existing = await tx`
              SELECT status
              FROM orders
              WHERE id = ${orderId}::uuid
                AND restaurant_id = ${restaurantId}::uuid
                AND branch_id = ${branchId}::uuid
              FOR UPDATE
            `

            if (existing.length === 0) {
              return { kind: 'not_found' as const }
            }

            const currentStatus = String(existing[0].status)

            if (!transitions[currentStatus]?.includes(nextStatus)) {
              return {
                kind: 'invalid_transition' as const,
                currentStatus,
              }
            }

            const updated = await tx`
              UPDATE orders
              SET
                status = ${nextStatus},
                updated_at = now()
              WHERE id = ${orderId}::uuid
                AND restaurant_id = ${restaurantId}::uuid
                AND branch_id = ${branchId}::uuid
              RETURNING
                id,
                order_number,
                status,
                updated_at
            `

            return {
              kind: 'updated' as const,
              order: updated[0],
            }
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if (result.value.kind === 'not_found') {
          return json({ error: 'Order not found' }, 404, cors)
        }

        if (result.value.kind === 'invalid_transition') {
          return json({
            error: 'Invalid order status transition',
            currentStatus: result.value.currentStatus,
            requestedStatus: nextStatus,
          }, 409, cors)
        }

        return json({
          success: true,
          order: result.value.order,
        }, 200, cors)
      }
      
      if (
  url.pathname.startsWith('/api/tenant/orders/') &&
  request.method === 'GET'
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  })

  const userId = session?.user?.id

  if (!userId) {
    return json({ error: 'Unauthorized' }, 401, cors)
  }

        const restaurantId = request.headers.get('X-Restaurant-Id')
        const branchId = url.searchParams.get('branchId')
        const orderId = url.pathname.split('/').pop()

        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

        if (
          !restaurantId ||
          !branchId ||
          !orderId ||
          !uuidPattern.test(restaurantId) ||
          !uuidPattern.test(branchId) ||
          !uuidPattern.test(orderId)
        ) {
          return json({ error: 'Invalid restaurant, branch or order ID' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            branchId,
            permission: 'order.view',
          },
          async (tx) => {
            const rows = await tx`
              SELECT
                o.id,
                o.order_number,
                o.order_type,
                o.status,
                o.customer_name,
                o.customer_phone,
                o.subtotal,
                o.tax_amount,
                o.discount_amount,
                o.total_amount,
                o.notes,
                o.created_at,
                o.updated_at,
                COALESCE(
                  json_agg(
                    json_build_object(
                      'id', oi.id,
                      'menuItemId', oi.menu_item_id,
                      'itemName', oi.item_name,
                      'quantity', oi.quantity,
                      'unitPrice', oi.unit_price,
                                           'totalPrice', oi.line_total,
                      'notes', oi.notes
                    )
                  ) FILTER (WHERE oi.id IS NOT NULL),
                  '[]'::json
                ) AS items
              FROM orders o
                            LEFT JOIN order_items oi
                ON oi.order_id = o.id
                AND oi.restaurant_id = o.restaurant_id
              WHERE o.id = ${orderId}::uuid
                AND o.restaurant_id = ${restaurantId}::uuid
                AND o.branch_id = ${branchId}::uuid
              GROUP BY o.id
              LIMIT 1
            `

            return rows[0] ?? null
          },
        )

        if (!result.ok) {
          return json({ error: result.error }, result.status, cors)
        }

        if (!result.value) {
          return json({ error: 'Order not found' }, 404, cors)
        }

        return json({ order: result.value }, 200, cors)
      }
      
      if (url.pathname === '/api/tenant/me' && request.method === 'GET') {
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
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

        if (result.ok === false) {
          return json(
            { error: result.error },
            result.status,
            cors,
          )
        }

        if (!result.value) {
          return json({ error: 'Restaurant not found' }, 404, cors)
        }

        return json({ restaurant: result.value }, 200, cors)
      }

      if (url.pathname === '/api/tenant/me' && request.method === 'PATCH') {
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const restaurantId = request.headers.get('X-Restaurant-Id') ?? ''
        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'A valid JSON request body is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return json({ error: 'A valid JSON request body is required' }, 400, cors)
        }

        const input = body as { name?: unknown }
        const name = typeof input.name === 'string' ? input.name.trim() : ''

        if (name.length < 2 || name.length > 100) {
          return json({ error: 'Restaurant name must be 2–100 characters' }, 400, cors)
        }

        const result = await withRestaurantPermission(
          {
            sql: dbSql,
            userId,
            restaurantId,
            permission: 'restaurant.manage',
          },
          async (tx) => {
            const rows = await tx`
              update restaurants
              set name = ${name}
              where id = ${restaurantId}::uuid
              returning id, name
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
        const session = await auth.api.getSession({
          headers: request.headers,
        })

        const userId = session?.user?.id

        if (!userId) {
          return json({ error: 'Authentication required' }, 401, cors)
        }

        const rawBody = await request.text()

        if (rawBody.length > 4096) {
          return json({ error: 'Request body is too large' }, 413, cors)
        }

        let body: unknown

        try {
          body = JSON.parse(rawBody)
        } catch {
          return json({ error: 'A valid JSON request body is required' }, 400, cors)
        }

        if (!body || typeof body !== 'object') {
          return json({ error: 'A valid JSON request body is required' }, 400, cors)
        }

        const input = body as {
          restaurantName?: unknown
          branchName?: unknown
        }

        const rawRestaurantName = input.restaurantName
        const rawBranchName = input.branchName

        const restaurantName =
          typeof rawRestaurantName === 'string'
            ? rawRestaurantName.trim()
            : ''

        const branchName =
          typeof rawBranchName === 'string'
            ? rawBranchName.trim()
            : 'Main Branch'

        if (restaurantName.length < 2 || restaurantName.length > 100) {
          return json({
            error: 'Restaurant name must be 2–100 characters',
          }, 400, cors)
        }

        if (branchName.length < 2 || branchName.length > 100) {
          return json({
            error: 'Branch name must be 2–100 characters',
          }, 400, cors)
        }

        const restaurantId = crypto.randomUUID()
        const branchId = crypto.randomUUID()
        const membershipId = crypto.randomUUID()

        const roleIds = {
          Owner: crypto.randomUUID(),
          Admin: crypto.randomUUID(),
          Manager: crypto.randomUUID(),
          Staff: crypto.randomUUID(),
        }

        const slugBase = restaurantName
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 70) || 'restaurant'

        const slug = `${slugBase}-${restaurantId.slice(0, 8)}`

                const permissions = [
          'restaurant.view',
          'restaurant.manage',
          'branch.view',
          'branch.manage',
          'member.view',
          'member.manage',
          'role.view',
          'role.manage',
          'invitation.manage',
          'audit.view',
          'menu.view',
          'menu.manage',
          'order.view',
          'order.manage',
          'kitchen.update',
        ]

        await dbSql.begin(async (tx) => {
          await tx`
            select set_config(
              'app.current_tenant_id',
              ${restaurantId},
              true
            )
          `

          await tx`
            insert into restaurants
              (id, name, slug, timezone, currency, status)
            values
              (${restaurantId}::uuid, ${restaurantName}, ${slug},
               'Asia/Kolkata', 'INR', 'active')
          `

          await tx`
            insert into restaurant_memberships
              (id, restaurant_id, user_id, status, joined_at)
            values
              (${membershipId}::uuid, ${restaurantId}::uuid,
               ${userId}, 'active', now())
          `

          await tx`
            insert into branches
              (id, restaurant_id, name, code, status)
            values
              (${branchId}::uuid, ${restaurantId}::uuid,
               ${branchName}, 'MAIN', 'active')
          `

          await tx`
            insert into branch_memberships
              (id, restaurant_id, branch_id, membership_id)
            values
              (${crypto.randomUUID()}::uuid, ${restaurantId}::uuid,
               ${branchId}::uuid, ${membershipId}::uuid)
          `

          for (const roleName of Object.keys(roleIds) as Array<keyof typeof roleIds>) {
            await tx`
              insert into roles
                (id, restaurant_id, name, description, is_system)
              values
                (${roleIds[roleName]}::uuid, ${restaurantId}::uuid,
                 ${roleName}, ${roleName} || ' role', true)
            `
          }

                              const grants: Record<string, string[]> = {
            Owner: permissions,
            Admin: permissions.filter((permission) => permission !== 'audit.view'),
            Manager: [
              'restaurant.view',
              'branch.view',
              'member.view',
              'invitation.manage',
              'menu.view',
              'order.view',
              'order.manage',
              'kitchen.update',
            ],
            Staff: [
              'restaurant.view',
              'branch.view',
              'order.view',
              'kitchen.update',
            ],
                              }

          for (const [roleName, keys] of Object.entries(grants)) {
            for (const permissionKey of keys) {
              await tx`
                insert into role_permissions
                  (id, restaurant_id, role_id, permission_key)
                values
                  (${crypto.randomUUID()}::uuid, ${restaurantId}::uuid,
                   ${roleIds[roleName as keyof typeof roleIds]}::uuid,
                   ${permissionKey})
              `
            }
          }

          await tx`
            insert into membership_roles
              (id, restaurant_id, membership_id, role_id)
            values
              (${crypto.randomUUID()}::uuid, ${restaurantId}::uuid,
               ${membershipId}::uuid, ${roleIds.Owner}::uuid)
          `
        })

        return json({
          restaurantId,
          branchId,
          message: 'Restaurant workspace created',
        }, 201, cors)
      }

      return json({ error: 'Not found' }, 404, cors)
        } catch (error) {
      const dbError = error as {
        code?: unknown
        cause?: {
          code?: unknown
          message?: unknown
        }
      }

      console.error('Serveza API request failed:', {
        path: url.pathname,
        method: request.method,
        name: error instanceof Error ? error.name : 'UnknownError',
        message: error instanceof Error ? error.message : String(error),
        code: dbError.code ?? null,
        causeCode: dbError.cause?.code ?? null,
        causeMessage: dbError.cause?.message ?? null,
      })

      if (url.pathname.startsWith('/api/auth/')) {
        return json({
          ok: false,
          error: 'Authentication service error',
        }, 500, cors)
      }
      return json({ error: 'Internal server error' }, 500, cors)
          } finally {
      if (sql) {
        await sql.end({ timeout: 2 })
      }
    }
  },
}
