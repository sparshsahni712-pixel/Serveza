
import { useCallback, useEffect, useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'

type Branch = {
  id: string
  name: string
  status: string
}

type Order = {
  id: string
  order_number: string | number
  order_type: string
  status: string
  customer_name: string | null
  customer_phone: string | null
  subtotal: string | number
tax_amount: string | number
discount_amount: string | number
total_amount: string | number
  notes: string | null
  created_at: string
  item_count: number
}

const TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: ['completed'],
  completed: [],
  cancelled: [],
}

const label = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

const money = (value: string | number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(value) || 0)

export function OrdersPage() {
  const restaurantId = localStorage.getItem('serveza.restaurantId') || ''

  const [branches, setBranches] = useState<Branch[]>([])
  const [branchId, setBranchId] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [updating, setUpdating] = useState('')
  const [selected, setSelected] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadOrders = useCallback(async () => {
    if (!restaurantId || !branchId) return

    setLoadingOrders(true)
    setError('')

    try {
      const params = new URLSearchParams({ branchId })
      if (filter !== 'all') params.set('status', filter)

      const response = await fetch(
        new URL(`/api/tenant/orders?${params}`, API_BASE_URL),
        {
          credentials: 'include',
          headers: { 'X-Restaurant-Id': restaurantId },
        },
      )

      const data = await response.json() as {
        orders?: Order[]
        error?: string
      }

      if (!response.ok) throw new Error(data.error || 'Could not load orders')

      setOrders(data.orders ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders')
    } finally {
      setLoadingOrders(false)
    }
  }, [restaurantId, branchId, filter])

  useEffect(() => {
    let cancelled = false

    const loadBranches = async () => {
      if (!restaurantId) {
        setError('Restaurant workspace not found. Verify your restaurant from Account.')
        setLoading(false)
        return
      }

      try {
        const response = await fetch(
          new URL('/api/tenant/branches', API_BASE_URL),
          {
            credentials: 'include',
            headers: { 'X-Restaurant-Id': restaurantId },
          },
        )

        const data = await response.json() as {
          branches?: Branch[]
          error?: string
        }

        if (!response.ok) throw new Error(data.error || 'Could not load branches')
        if (cancelled) return

        const active = (data.branches ?? []).filter(
          branch => branch.status === 'active',
        )

        setBranches(active)

        const saved = localStorage.getItem('serveza.branchId')
        const branch = active.find(item => item.id === saved) ?? active[0]

        if (branch) {
          setBranchId(branch.id)
          localStorage.setItem('serveza.branchId', branch.id)
        } else {
          setError('No active branch found.')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load branches')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadBranches()
    return () => { cancelled = true }
  }, [restaurantId])

  useEffect(() => {
    void loadOrders()
  }, [loadOrders])

  const updateStatus = async (order: Order) => {
    const status = selected[order.id]
    if (!status) return

    setUpdating(order.id)
    setError('')
    setNotice('')

    try {
      const response = await fetch(
        new URL(
          `/api/tenant/orders/${order.id}/status?branchId=${encodeURIComponent(branchId)}`,
          API_BASE_URL,
        ),
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId,
          },
          body: JSON.stringify({ status }),
        },
      )

      const data = await response.json() as {
        order?: { status: string }
        error?: string
      }

      if (!response.ok) throw new Error(data.error || 'Status update failed')

      setNotice(`Order #${order.order_number} updated successfully.`)
      setSelected(current => {
        const next = { ...current }
        delete next[order.id]
        return next
      })

      await loadOrders()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed')
    } finally {
      setUpdating('')
    }
  }

  if (loading) {
    return <p className="text-sm text-taupe">Loading branches…</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Orders</h1>
          <p className="mt-2 text-sm text-taupe">
            Live restaurant order management.
          </p>
        </div>

        <button
          onClick={() => void loadOrders()}
          disabled={loadingOrders || !branchId}
          className="rounded-card border border-sand px-4 py-2 text-sm"
        >
          Refresh orders
        </button>
      </div>

      <div className="flex flex-wrap gap-4 rounded-card border border-sand bg-white p-4">
        <label className="flex-1 text-sm">
          Branch
          <select
            value={branchId}
            onChange={event => {
              setBranchId(event.target.value)
              localStorage.setItem('serveza.branchId', event.target.value)
            }}
            className="mt-2 w-full rounded-card border border-sand p-2"
          >
            {branches.map(branch => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex-1 text-sm">
          Status filter
          <select
            value={filter}
            onChange={event => setFilter(event.target.value)}
            className="mt-2 w-full rounded-card border border-sand p-2"
          >
            <option value="all">All statuses</option>
            {Object.keys(TRANSITIONS).map(status => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-card border border-terracotta/30 p-3 text-sm text-terracotta">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="rounded-card border border-sand p-3 text-sm">
          {notice}
        </p>
      )}

      {loadingOrders ? (
        <p className="p-6 text-center text-sm text-taupe">Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="rounded-card border border-sand bg-white p-8 text-center">
          <h2 className="text-xl">No orders found</h2>
          <p className="mt-2 text-sm text-taupe">
            New customer orders will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => {
            const options = TRANSITIONS[order.status] ?? []

            return (
              <article
                key={order.id}
                className="rounded-card border border-sand bg-white p-4 md:p-5"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Order #{order.order_number}
                    </h2>
                    <p className="mt-1 text-sm text-taupe">
                      {label(order.order_type)} · {order.item_count} items
                    </p>
                    <p className="mt-1 text-xs text-taupe">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                    <p className="mt-2 text-sm">
                      {order.customer_name || 'Guest'}
                      {order.customer_phone ? ` · ${order.customer_phone}` : ''}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-semibold">
                      {money(order.total_amount)}
                    </p>
                    <span className="mt-2 inline-block rounded-full bg-sand px-3 py-1 text-xs">
                      {label(order.status)}
                    </span>
                  </div>
                   </div> 
                                  <div className="mt-4 rounded-card border border-sand p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-taupe">Subtotal</span>
                    <span>{money(order.subtotal)}</span>
                  </div>

                  <div className="mt-2 flex justify-between">
                    <span className="text-taupe">Tax</span>
                    <span>{money(order.tax_amount)}</span>
                  </div>

                  {Number(order.discount_amount) > 0 && (
                    <div className="mt-2 flex justify-between">
                      <span className="text-taupe">Discount</span>
                      <span>−{money(order.discount_amount)}</span>
                    </div>
                  )}

                  <div className="mt-2 flex justify-between border-t border-sand pt-2 font-semibold">
                    <span>Total</span>
                    <span>{money(order.total_amount)}</span>
                </div>
                </div>

                {order.notes && (
                  <p className="mt-3 rounded border border-sand p-3 text-sm text-taupe">
                    Note: {order.notes}
                  </p>
                )}

                {options.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-sand pt-4">
                    <label className="flex-1 text-sm">
                      Next status
                      <select
                        value={selected[order.id] ?? ''}
                        onChange={event =>
                          setSelected(current => ({
                            ...current,
                            [order.id]: event.target.value,
                          }))
                        }
                        className="mt-2 w-full rounded-card border border-sand p-2"
                      >
                        <option value="">Choose status</option>
                        {options.map(status => (
                          <option key={status} value={status}>
                            {label(status)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      onClick={() => void updateStatus(order)}
                      disabled={!selected[order.id] || updating === order.id}
                      className="rounded-card bg-charcoal px-4 py-2 text-sm text-ivory disabled:opacity-50"
                    >
                      {updating === order.id ? 'Updating…' : 'Update status'}
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
