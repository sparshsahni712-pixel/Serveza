import postgres from 'postgres'

type SqlClient = ReturnType<typeof postgres>

// Keep this list aligned with the permission keys seeded in the database.
export type PermissionKey =
  | 'restaurant.view'
  | 'restaurant.manage'
  | 'branch.view'
  | 'branch.manage'
  | 'member.view'
  | 'member.manage'
  | 'role.view'
  | 'role.manage'
  | 'invitation.manage'
  | 'audit.view'
  | 'menu.view'
  | 'menu.manage'
  | 'order.view'
  | 'order.manage'
  | 'kitchen.update'
type AuthorizationInput = {
  sql: SqlClient
  userId: string
  restaurantId: string
  permission: PermissionKey
  branchId?: string
}
type AuthorizationResult<T> =
  | {
      ok: true
      value: T
    }
  | {
      ok: false
      status: 400 | 403
      error: string
  }

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Runs authorization and the protected database operation in one transaction.
 * The tenant setting is transaction-local, so protected queries MUST use `tx`
 * supplied to the callback and must not use the outer `sql` client.
 */
export async function withRestaurantPermission<T>(
  input: AuthorizationInput,
  operation: (tx: any, membershipId: string) => Promise<T>,
): Promise<AuthorizationResult<T>> {
  const {
    sql,
    userId,
    restaurantId,
    permission,
    branchId,
  } = input

  if (!UUID_PATTERN.test(restaurantId)) {
    return { ok: false, status: 400, error: 'Invalid restaurant ID' }
  }

  if (branchId && !UUID_PATTERN.test(branchId)) {
    return { ok: false, status: 400, error: 'Invalid branch ID' }
  }

  if (!userId || typeof userId !== 'string') {
    return { ok: false, status: 403, error: 'Access denied' }
  }

  return sql.begin(async (tx) => {
    // Set tenant context before querying any tenant-protected table.
    await tx`
      select set_config('app.current_tenant_id', ${restaurantId}, true)
    `

    // The request's restaurant ID is only a selector.
    // Access is granted only if this authenticated user has an active membership.
    const memberships = await tx`
  select rm.id
  from restaurant_memberships rm
  inner join restaurants r
    on r.id = rm.restaurant_id
  where rm.restaurant_id = ${restaurantId}::uuid
    and rm.user_id = ${userId}
    and rm.status = 'active'
    and r.status = 'active'
  limit 1
`

    if (memberships.length === 0) {
      return {
        ok: false as const,
        status: 403 as const,
        error: 'Access denied',
      }
    }

    const membershipId = memberships[0].id as string

    // If a branch is specified, the membership must belong to that branch.
    if (branchId) {
            const branchMemberships = await tx`
        select bm.id
        from branch_memberships bm
        inner join branches b
          on b.id = bm.branch_id
          and b.restaurant_id = bm.restaurant_id
        where bm.restaurant_id = ${restaurantId}::uuid
          and bm.branch_id = ${branchId}::uuid
          and bm.membership_id = ${membershipId}::uuid
          and b.status = 'active'
        limit 1
      `
      `

      if (branchMemberships.length === 0) {
        return {
          ok: false as const,
          status: 403 as const,
          error: 'Access denied',
        }
      }
    }

    // Resolve permissions through the user's assigned roles.
    const grants = await tx`
      select rp.permission_key
      from membership_roles mr
      inner join roles r
        on r.id = mr.role_id
       and r.restaurant_id = mr.restaurant_id
      inner join role_permissions rp
        on rp.role_id = r.id
       and rp.restaurant_id = r.restaurant_id
      where mr.restaurant_id = ${restaurantId}::uuid
        and mr.membership_id = ${membershipId}::uuid
        and rp.permission_key = ${permission}
      limit 1
    `

    if (grants.length === 0) {
      return {
        ok: false as const,
        status: 403 as const,
        error: 'Insufficient permission',
      }
    }

    // IMPORTANT: protected database queries must use this same transaction.
    const value = await operation(tx, membershipId)

    return { ok: true as const, value }
  })
}
