
import { useCallback, useEffect, useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'

type OrderItem = {
  id: string
  menuItemId: string
  itemName: string
  quantity: number
  unitPrice: string | number
  totalPrice: string | number
  notes: string | null
}

type Order = {
  id: string
  order_number: string | number
  order_type: string
  status: string
  customer_name: string | null
  customer_phone: string | null
  total_amount: string | number
  notes: string | null
  created_at: string
  items: OrderItem[]
}

const COLUMNS = [
  { title: 'New', status: 'pending' },
  { title: 'Accepted', status: 'confirmed' },
  { title: 'Preparing', status: 'preparing' },
  { title: 'Ready', status: 'ready' },
]

const NEXT_STATUS: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'served',
}

const money = (value: string | number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(value) || 0)

const label = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

export function KitchenBoard() {
  const restaurantId =
    localStorage.getItem('serveza.restaurantId') || ''

  const branchId =
    localStorage.getItem('serveza.branchId') || ''

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadOrders = useCallback(async (showLoading = true) => {
    if (!restaurantId || !branchId) {
      setError('Restaurant or branch not found. Open Restaurant Admin first.')
      setLoading(false)
      return
    }

    if (showLoading) setLoading(true)
    setError('')

    try {
      const headers = {
        'X-Restaurant-Id': restaurantId,
      }

      const params = new URLSearchParams({ branchId })

      const response = await fetch(
        new URL(`/api/tenant/orders?${params}`, API_BASE_URL),
        { credentials: 'include', headers },
      )

      const data = await response.json() as {
        orders?: Order[]
        error?: string
      }

      if (!response.ok) {
        throw new Error(data.error || 'Could not load kitchen orders')
      }

      const activeOrders = (data.orders || []).filter(order =>
        ['pending', 'confirmed', 'preparing', 'ready'].includes(order.status)
      )

      const detailedOrders = await Promise.all(
        activeOrders.map(async order => {
          const detailResponse = await fetch(
            new URL(
              `/api/tenant/orders/${order.id}?branchId=${encodeURIComponent(branchId)}`,
              API_BASE_URL,
            ),
            { credentials: 'include', headers },
          )

          const detailData = await detailResponse.json() as {
            order?: Order
            error?: string
          }

          if (!detailResponse.ok) {
            throw new Error(
              detailData.error || `Could not load order ${order.order_number}`
            )
          }

          return detailData.order!
        }),
      )

      setOrders(detailedOrders)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Kitchen loading failed'
      )
    } finally {
      setLoading(false)
    }
  }, [restaurantId, branchId])

  useEffect(() => {
    void loadOrders()

    const interval = window.setInterval(() => {
      void loadOrders(false)
    }, 15000)

    return () => window.clearInterval(interval)
  }, [loadOrders])

  const advance = async (order: Order) => {
    const status = NEXT_STATUS[order.status]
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
        error?: string
      }

      if (!response.ok) {
        throw new Error(data.error || 'Could not update order')
      }

      setNotice(
        `Order #${order.order_number} moved to ${label(status)}.`
      )

      await loadOrders(false)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Status update failed'
      )
    } finally {
      setUpdating('')
    }
  }

  if (loading) {
    return (
      <p className="p-6 text-center text-sand">
        Loading real kitchen orders...
      </p>
    )
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading">Kitchen Display</h1>
          <p className="mt-1 text-sm text-sand">
            Live restaurant orders and preparation tracking.
          </p>
        </div>

        <button
          onClick={() => void loadOrders()}
          disabled={loading || !!updating}
          className="rounded border border-sand px-4 py-2 text-sm hover:bg-sand hover:text-charcoal"
        >
          Refresh orders
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded border border-terracotta p-3 text-sm text-terracotta">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="mb-4 rounded border border-sand p-3 text-sm text-sand">
          {notice}
        </p>
      )}

      <div className="mb-5 text-sm text-sand">
        {orders.length} active kitchen orders · Auto-refresh every 15 seconds
      </div>

      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-4">
        {COLUMNS.map(column => {
          const list = orders.filter(
            order => order.status === column.status
          )

          return (
            <section
              key={column.status}
              className="w-[85vw] shrink-0 snap-center rounded-card bg-[#2f2c27] p-4 md:w-auto"
            >
              <h2 className="flex items-baseline justify-between text-2xl">
                {column.title}
                <span className="text-sm text-sand">
                  {list.length}
                </span>
              </h2>

              <div className="mt-4 space-y-3">
                {list.length === 0 && (
                  <p className="rounded-card border border-dashed border-taupe p-4 text-center text-sm text-sand">
                    No orders
                  </p>
                )}

                {list.map(order => {
                  const minutes = Math.max(
                    0,
                    Math.floor(
                      (Date.now() - new Date(order.created_at).getTime()) / 60000
                    )
                  )

                  return (
                    <article
                      key={order.id}
                      className="rounded-card bg-ivory p-4 text-charcoal"
                    >
                      <div className="flex justify-between gap-2">
                        <h3 className="font-semibold">
                          #{order.order_number}
                        </h3>
                        <span className="text-xs text-taupe">
                          {label(order.order_type)}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-taupe">
                        {order.customer_name || 'Guest'}
                      </p>

                      <div className="mt-3 border-t border-sand pt-3">
                        <p className="mb-2 text-xs font-semibold uppercase">
                          Order items
                        </p>

                        {order.items.map(item => (
                          <div key={item.id} className="mb-2 text-sm">
                            <div className="flex justify-between gap-2">
                              <span>
                                {item.quantity} × {item.itemName}
                              </span>
                              <span>
                                {money(item.totalPrice)}
                              </span>
                            </div>

                            {item.notes && (
                              <p className="text-xs text-terracotta">
                                Note: {item.notes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {order.notes && (
                        <p className="mt-2 rounded border border-sand p-2 text-xs">
                          Customer note: {order.notes}
                        </p>
                      )}

                      <div className="mt-3 flex justify-between border-t border-sand pt-3 text-xs text-taupe">
                        <span>{minutes} min elapsed</span>
                        <span className="font-semibold text-charcoal">
                          {money(order.total_amount)}
                        </span>
                      </div>

                      <button
                        onClick={() => void advance(order)}
                        disabled={updating === order.id}
                        className="mt-3 w-full rounded bg-charcoal px-3 py-2 text-xs text-ivory disabled:opacity-50"
                      >
                        {updating === order.id
                          ? 'Updating...'
                          : order.status === 'ready'
                            ? 'Mark served'
                            : `Move to ${label(NEXT_STATUS[order.status])}`}
                      </button>
                    </article>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
