
import { SkipLink } from '../components/shared/SkipLink'
import { useEffect, useState, type FormEvent } from 'react'
import { useRouteFocus } from '../hooks/useRouteFocus'
import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { Modal } from '../components/ui/Modal'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Dropdown } from '../components/ui/Dropdown'
import { EmptyState } from '../components/shared/States'
import { API_BASE_URL } from '../lib/auth-client'
import {
  ORDER_TYPES,
  money,
  type CartLine,
  type CustomerCtx,
  type OrderType,
} from '../features/orders/menuData'

interface CreateOrderResponse {
  success?: boolean
  alreadyCreated?: boolean
  order?: {
    id: string
    order_number: string
    status: string
    total_amount: string | number
    tracking_token: string
    updated_at: string
  }
  error?: string
}
interface PublicTaxSettings {
  tax_enabled: boolean
  tax_rate: string | number
  tax_inclusive: boolean
}
interface TrackingOrder {
  order_number: string
  status: string
  updated_at: string
  tracking_token: string
}
export function CustomerLayout() {
  useRouteFocus()

  const [searchParams] = useSearchParams()
  const restaurantId = searchParams.get('restaurantId')

  const restaurantQuery = searchParams.toString()

  const menuUrl = restaurantQuery
    ? `/demo/customer?${restaurantQuery}`
    : '/demo/customer'

  const profileUrl = restaurantQuery
    ? `/demo/customer/profile?${restaurantQuery}`
    : '/demo/customer/profile'

  const [cartOpen, setCartOpen] = useState(false)
  const [lines, setLines] = useState<CartLine[]>([])
  const [type, setType] = useState<OrderType>(ORDER_TYPES[0])
  const [query, setQuery] = useState('')
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [taxSettings, setTaxSettings] = useState<PublicTaxSettings>({
  tax_enabled: false,
  tax_rate: 0,
  tax_inclusive: false,
})

  const [submitting, setSubmitting] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [orderConfirmation, setOrderConfirmation] = useState('')
const [trackingOrder, setTrackingOrder] = useState<TrackingOrder | null>(null)
const [trackingError, setTrackingError] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => crypto.randomUUID()
  )

  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    address: '',
    notes: '',
  })
  const [paymentMethod, setPaymentMethod] = useState<'cash'>('cash')
useEffect(() => {
  let cancelled = false

  async function loadTaxSettings() {
    if (!restaurantId) return

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/public/restaurants/${encodeURIComponent(restaurantId)}/menu`
      )

      if (!response.ok) return

      const data = await response.json()

      if (!cancelled && data.taxSettings) {
        setTaxSettings(data.taxSettings)
      }
    } catch {
      // Keep default tax settings if the request fails.
    }
  }

  loadTaxSettings()

  return () => {
    cancelled = true
  }
}, [restaurantId])
  useEffect(() => {
    const trackingToken = trackingOrder?.tracking_token

  if (typeof restaurantId !== 'string' || typeof trackingToken !== 'string') {
    return
  }

  const trackingUrl = `${API_BASE_URL}/api/public/restaurants/${encodeURIComponent(restaurantId)}/orders/track/${encodeURIComponent(trackingToken)}`

  let cancelled = false
  const terminalStatuses = ['completed', 'cancelled']

  async function refreshTracking() {
    try {
            const response = await fetch(trackingUrl)
    

      if (!response.ok) {
        throw new Error('Unable to refresh order status.')
      }

      const data = await response.json()

      if (!cancelled && data.order) {
        setTrackingOrder(current =>
          current
            ? {
                ...current,
                status: data.order.status,
                updated_at: data.order.updated_at,
              }
            : current
        )
        setTrackingError('')
      }
    } catch {
      if (!cancelled) {
        setTrackingError('Live status temporarily unavailable. Retrying...')
      }
    }
  }

  refreshTracking()

    if (terminalStatuses.includes((trackingOrder?.status ?? '').toLowerCase())) {
    return () => {
      cancelled = true
    }
  }

  const interval = window.setInterval(refreshTracking, 5000)

  return () => {
    cancelled = true
    window.clearInterval(interval)
  }
}, [restaurantId, trackingOrder?.tracking_token, trackingOrder?.status])
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const total = lines.reduce((n, l) => n + l.qty * l.unit, 0)
  const taxRate = taxSettings.tax_enabled
  ? Number(taxSettings.tax_rate)
  : 0

const subtotalPaise = Math.round(total * 100)

const taxPaise = taxRate > 0
  ? taxSettings.tax_inclusive
    ? subtotalPaise - Math.round(
        (subtotalPaise * 100) / (100 + taxRate)
      )
    : Math.round((subtotalPaise * taxRate) / 100)
  : 0

const displaySubtotal = taxSettings.tax_enabled && taxSettings.tax_inclusive
  ? (subtotalPaise - taxPaise) / 100
  : total

const displayTax = taxPaise / 100

const displayTotal = taxSettings.tax_enabled && !taxSettings.tax_inclusive
  ? (subtotalPaise + taxPaise) / 100
  : total

  const add: CustomerCtx['add'] = (l, qty) => {
    setCheckoutError('')
    setOrderConfirmation('')
    setIdempotencyKey(crypto.randomUUID())

    setLines(ls =>
      ls.some(x => x.key === l.key)
        ? ls.map(x =>
            x.key === l.key
  ? { ...x, qty: Math.min(20, x.qty + qty) }
  : x
          )
        : [...ls, { ...l, qty: Math.min(20, qty) }]
    )
  }

  const change = (key: string, d: number) => {
    setCheckoutError('')
    setOrderConfirmation('')
    setIdempotencyKey(crypto.randomUUID())

    setLines(ls =>
      ls
        .map(l =>
          l.key === key
  ? { ...l, qty: Math.min(20, Math.max(0, l.qty + d)) }
  : l
        )
        .filter(l => l.qty > 0)
    )
  }

  const placeOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (submitting || lines.length === 0) return

    if (!restaurantId) {
      setCheckoutError('Restaurant ID is missing. Please reopen the restaurant menu.')
      return
    }

    setSubmitting(true)
    setCheckoutError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/public/restaurants/${encodeURIComponent(restaurantId)}/orders`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customerName: customer.name.trim(),
            customerPhone: customer.phone.trim(),
            deliveryAddress: customer.address.trim(),
            notes: customer.notes.trim(),
            orderType: type,
            paymentMethod,
            idempotencyKey,
            items: lines.map(line => ({
              menuItemId: line.key,
              quantity: line.qty,
            })),
          }),
        }
      )

      const data = await response.json() as CreateOrderResponse

      if (!response.ok || !data.order) {
        throw new Error(data.error || 'Unable to place your order.')
      }

      setOrderConfirmation(
        `Order ${data.order.order_number} placed successfully. Status: ${data.order.status}.`
      )
if (data.order.tracking_token) {
  setTrackingOrder({
    order_number: data.order.order_number,
    status: data.order.status,
    updated_at: data.order.updated_at,
    tracking_token: data.order.tracking_token,
  })

  setTrackingError('')
}
      setLines([])
setCustomer({
  name: '',
  phone: '',
  address: '',
  notes: '',
})
      

      setIdempotencyKey(crypto.randomUUID())
      setCheckoutOpen(false)
      setCartOpen(true)
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const clearCart = () => {
    setLines([])
    setCheckoutError('')
    setOrderConfirmation('')
    setIdempotencyKey(crypto.randomUUID())
  }

  return (
    <div className="min-h-screen">
      <SkipLink />

      <header className="sticky top-0 z-20 border-b border-sand bg-ivory">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to={menuUrl} className="font-heading text-2xl font-bold">
            Serveza
          </Link>

          <input
            aria-label="Search menu"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search the menu"
            className="order-3 w-full rounded-card border border-sand bg-white px-4 py-2 text-sm sm:order-none sm:ml-auto sm:w-64"
          />

          <button
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${count} items`}
            className="relative ml-auto rounded-card border border-sand bg-white p-2 sm:ml-0"
          >
            <ShoppingBag size={20} />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 rounded-full bg-terracotta px-1.5 text-xs text-white">
                {count}
              </span>
            )}
          </button>

          <Dropdown
            label="Profile"
            align="right"
            items={[
              { label: 'My profile', to: profileUrl },
              { label: 'Menu', to: menuUrl },
              { label: 'Back to demo index', to: '/demo' },
            ]}
          />
        </div>
      </header>

      <main
  id="main"
  tabIndex={-1}
  className="focus:outline-none mx-auto max-w-5xl p-4 md:p-8"
>
  {trackingOrder && (
    <section className="mb-6 rounded-card border border-sand bg-white p-4">
      <h2 className="font-heading text-xl font-bold">
        Track your order
      </h2>

      <p className="mt-2 text-sm text-taupe">
        Order #{trackingOrder.order_number}
      </p>

      <p className="mt-3 text-lg font-semibold capitalize">
        {trackingOrder.status.replace(/_/g, ' ')}
      </p>

      <p className="mt-2 text-xs text-taupe">
        {trackingOrder.status.toLowerCase() === 'served'
          ? 'Your order has been served.'
          : trackingOrder.status.toLowerCase() === 'cancelled'
            ? 'This order was cancelled.'
            : 'Status refreshes automatically every 5 seconds.'}
      </p>

      {trackingError && (
        <p role="status" className="mt-2 text-xs text-red-700">
          {trackingError}
        </p>
      )}
    </section>
  )}

  <Outlet context={{ add, type, setType, query } satisfies CustomerCtx} />
</main>
      {/* CART MODAL */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title="Your cart"
      >
        <p className="mb-3 text-xs text-taupe">
          {count} {count === 1 ? 'item' : 'items'} in your cart · {type}
          <br />
          Review your items before placing the order.
        </p>

        {lines.length === 0 ? (
          <EmptyState
            title={orderConfirmation ? 'Order submitted' : 'Cart is empty'}
            description={
              orderConfirmation
                ? 'Your order has been sent to the restaurant.'
                : 'Add an item from the menu to get started.'
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-sand">
              {lines.map(l => (
                <li
                  key={l.key}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{l.name}</p>
                    <p className="text-xs text-taupe">{l.options}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      aria-label={`Remove one ${l.name}`}
                      className="h-7 w-7 rounded border border-sand"
                      onClick={() => change(l.key, -1)}
                    >
                      −
                    </button>

                    <span>{l.qty}</span>

                    <button
                      aria-label={`Add one ${l.name}`}
                      className="h-7 w-7 rounded border border-sand"
                      onClick={() => change(l.key, 1)}
                    >
                      +
                    </button>
                  </div>

                  <span>{money(l.qty * l.unit)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 text-sm">
  <p className="flex justify-between">
    <span>Subtotal</span>
    <span>{money(displaySubtotal)}</span>
  </p>

  {taxSettings.tax_enabled && (
    <p className="flex justify-between">
      <span>
        Tax {taxSettings.tax_inclusive ? 'included' : ''} ({taxRate}%)
      </span>
      <span>{money(displayTax)}</span>
    </p>
  )}

  <p className="flex justify-between border-t border-sand pt-2 font-semibold">
    <span>Total</span>
    <span>{money(displayTotal)}</span>
  </p>
</div>
          </>
        )}

        {orderConfirmation && (
          <p
            role="status"
            className="mt-4 rounded-card border border-sand bg-white p-3 text-sm"
          >
            {orderConfirmation}
          </p>
        )}

        {checkoutError && (
          <p
            role="alert"
            className="mt-4 rounded-card border border-sand p-3 text-sm text-red-700"
          >
            {checkoutError}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <Button
            className="flex-1"
            disabled={lines.length === 0 || submitting}
            onClick={() => {
              setCheckoutError('')
              setCartOpen(false)
              setCheckoutOpen(true)
            }}
          >
            Continue to checkout
          </Button>

          <Button
            variant="secondary"
            disabled={lines.length === 0 || submitting}
            onClick={clearCart}
          >
            Clear cart
          </Button>
        </div>
      </Modal>

      {/* CHECKOUT MODAL */}
      <Modal
        open={checkoutOpen}
        onClose={() => {
          if (!submitting) setCheckoutOpen(false)
        }}
        title="Checkout details"
      >
        <form className="space-y-4" onSubmit={placeOrder}>
          <p className="text-sm text-taupe">
            Enter your details to place your order.
          </p>

          <Input
            label="Customer name"
            required
            maxLength={150}
            value={customer.name}
            onChange={e =>
              setCustomer({ ...customer, name: e.target.value })
            }
            placeholder="Your full name"
          />

          <Input
            label="Mobile number"
            type="tel"
            required
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            value={customer.phone}
            onChange={e =>
              setCustomer({ ...customer, phone: e.target.value })
            }
            placeholder="10-digit mobile number"
          />

          {type === 'Delivery' && (
            <div className="space-y-1">
              <label
                className="text-sm font-medium"
                htmlFor="delivery-address"
              >
                Delivery address
              </label>

              <textarea
                id="delivery-address"
                required
                maxLength={500}
                value={customer.address}
                onChange={e =>
                  setCustomer({ ...customer, address: e.target.value })
                }
                className="w-full rounded-card border border-sand bg-white px-4 py-3 text-sm"
                rows={3}
                placeholder="Enter complete delivery address"
              />
            </div>
          )}

          <div className="space-y-1">
            <label
              className="text-sm font-medium"
              htmlFor="order-notes"
            >
              Special instructions (optional)
            </label>

            <textarea
              id="order-notes"
              maxLength={1000}
              value={customer.notes}
              onChange={e =>
                setCustomer({ ...customer, notes: e.target.value })
              }
              className="w-full rounded-card border border-sand bg-white px-4 py-3 text-sm"
              rows={2}
              placeholder="Any instructions for the restaurant?"
            />
          </div>

          <div className="rounded-card border border-sand bg-white p-3 text-sm">
            <p className="flex justify-between">
              <span>Order type</span>
              <strong>{type}</strong>
            </p>

            <div className="mt-2 space-y-2">
  <p className="flex justify-between">
    <span>Subtotal</span>
    <strong>{money(displaySubtotal)}</strong>
  </p>

  {taxSettings.tax_enabled && (
    <p className="flex justify-between">
      <span>
        Tax {taxSettings.tax_inclusive ? 'included' : ''} ({taxRate}%)
      </span>
      <strong>{money(displayTax)}</strong>
    </p>
  )}

  <p className="flex justify-between border-t border-sand pt-2 font-semibold">
    <span>Total</span>
    <strong>{money(displayTotal)}</strong>
  </p>
          </div>
          </div>

                    <div className="rounded-card border border-sand bg-white p-3">
            <p className="text-sm font-semibold">Payment method</p>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="paymentMethod"
                value="cash"
                checked={paymentMethod === 'cash'}
                onChange={() => setPaymentMethod('cash')}
              />
              Cash — pay at the restaurant or on delivery
            </label>
            <p className="mt-2 text-xs text-taupe">
              Online payment will be available after payment gateway integration.
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={submitting}
              onClick={() => {
                setCheckoutOpen(false)
                setCartOpen(true)
              }}
            >
              Back to cart
            </Button>

            <Button
              type="submit"
              className="flex-1"
              disabled={submitting || lines.length === 0}
            >
              {submitting ? 'Placing order...' : 'Place order'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
