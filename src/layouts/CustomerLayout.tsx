import { SkipLink } from '../components/shared/SkipLink'
import { useState } from 'react'
import { useRouteFocus } from '../hooks/useRouteFocus'
import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { Modal } from '../components/ui/Modal'
import { Button } from '../components/ui/Button'
import { Dropdown } from '../components/ui/Dropdown'
import { EmptyState } from '../components/shared/States'
import { Input } from '../components/ui/Input'
import { ORDER_TYPES, money, type CartLine, type CustomerCtx, type OrderType } from '../features/orders/menuData'
export function CustomerLayout() {
  useRouteFocus()
  const [searchParams] = useSearchParams()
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
  const [previewed, setPreviewed] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
const [customer, setCustomer] = useState({
  name: '',
  phone: '',
  address: '',
  notes: '',
})
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const total = lines.reduce((n, l) => n + l.qty * l.unit, 0)
  const add: CustomerCtx['add'] = (l, qty) => setLines(ls => ls.some(x => x.key === l.key) ? ls.map(x => x.key === l.key ? { ...x, qty: x.qty + qty } : x) : [...ls, { ...l, qty }])
  const change = (key: string, d: number) => { setPreviewed(false); setLines(ls => ls.map(l => l.key === key ? { ...l, qty: l.qty + d } : l).filter(l => l.qty > 0)) }
  return (<div className="min-h-screen"><SkipLink />
    <header className="sticky top-0 z-20 border-b border-sand bg-ivory"><div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
      <Link to={menuUrl} className="font-heading text-2xl font-bold">
  Serveza
</Link>
      <input aria-label="Search menu" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search the menu" className="order-3 w-full rounded-card border border-sand bg-white px-4 py-2 text-sm sm:order-none sm:ml-auto sm:w-64" />
      <button onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`} className="relative ml-auto rounded-card border border-sand bg-white p-2 sm:ml-0"><ShoppingBag size={20} />
        {count > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-terracotta px-1.5 text-xs text-white">{count}</span>}</button>
      <Dropdown
  label="Profile"
  align="right"
  items={[
    { label: 'My profile', to: profileUrl },
    { label: 'Menu', to: menuUrl },
    { label: 'Back to demo index', to: '/demo' },
  ]}
/>      </div></header>
    <main id="main" tabIndex={-1} className="focus:outline-none mx-auto max-w-5xl p-4 md:p-8"><Outlet context={{ add, type, setType, query } satisfies CustomerCtx} /></main>
    <Modal open={cartOpen} onClose={() => setCartOpen(false)} title="Your cart">
  <p className="mb-3 text-xs text-taupe">
  {count} {count === 1 ? 'item' : 'items'} in your cart · {type}
  <br />
  Demonstration only. Nothing is ordered or paid.
</p>
      {lines.length === 0 ? <EmptyState title="Cart is empty" description="Add a sample item from the menu." /> : <>
        <ul className="divide-y divide-sand">{lines.map(l => <li key={l.key} className="flex items-center justify-between gap-3 py-3 text-sm">
          <div><p className="font-medium">{l.name}</p><p className="text-xs text-taupe">{l.options}</p></div>
          <div className="flex items-center gap-2"><button aria-label={`Remove one ${l.name}`} className="h-7 w-7 rounded border border-sand" onClick={() => change(l.key, -1)}>−</button><span>{l.qty}</span>
            <button aria-label={`Add one ${l.name}`} className="h-7 w-7 rounded border border-sand" onClick={() => change(l.key, 1)}>+</button></div><span>{money(l.qty * l.unit)}</span></li>)}</ul>
        <p className="mt-4 flex justify-between font-medium"><span>subtotal</span><span>{money(total)}</span></p></>}
      {previewed && <p role="status" className="mt-4 rounded-card border border-sand bg-white p-3 text-sm">Demo only: no order was sent and no payment was taken. Real ordering arrives in a later phase.</p>}
      <div className="mt-6 flex gap-3">
  <Button
    className="flex-1"
    disabled={lines.length === 0}
    onClick={() => {
      setCartOpen(false)
      setCheckoutOpen(true)
    }}
  >
    Continue to checkout
  </Button>
  <Button
    variant="secondary"
    disabled={lines.length === 0}
    onClick={() => {
      setLines([])
      setPreviewed(false)
    }}
  >
    Clear cart
  </Button>
</div>
