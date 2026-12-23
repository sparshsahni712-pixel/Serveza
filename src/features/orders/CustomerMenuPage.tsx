
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { Tabs } from '../../components/ui/Tabs'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/shared/States'
import { useEffect, useMemo, useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'
import { ADDONS, MENU, ORDER_TYPES, SIZES, money, type CustomerCtx, type MenuItem } from './menuData'
interface PublicMenuItem {
  id: string
  category_id: string | null
  name: string
  description: string | null
  price: string
  image_url: string | null
  preparation_time_minutes: number | null
}

interface PublicMenuCategory {
  id: string
  name: string
  description: string | null
  sort_order: number
  items: PublicMenuItem[]
}

interface PublicMenuResponse {
  restaurant: {
    id: string
    name: string
    slug: string
    currency: string
  }
  categories: PublicMenuCategory[]
  uncategorizedItems: PublicMenuItem[]
}
function ItemCard({ item, onOpen }: { item: MenuItem; onOpen: () => void }) {
  return (<Card className="p-0"><div aria-hidden className="h-28 rounded-t-card bg-sand" /><div className="p-4">
    <div className="flex items-start justify-between gap-2"><h3 className="text-2xl">{item.name}</h3><span className="text-sm">{money(item.price)}</span></div>
    <p className="mt-1 text-sm text-taupe">{item.desc}</p>{item.tag && <p className="mt-2 text-xs text-terracotta">{item.tag}</p>}
    <div className="mt-3"><Button variant="secondary" onClick={onOpen}>Customise</Button></div></div></Card>)
}
export function CustomerMenuPage() {
  const { add, type, setType, query } = useOutletContext<CustomerCtx>()
  const [searchParams] = useSearchParams()
  const restaurantId = searchParams.get('restaurantId')

  const [menuData, setMenuData] = useState<PublicMenuResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [menuError, setMenuError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadMenu() {
      if (!restaurantId) {
        setMenuError('Restaurant ID is missing from the URL.')
        setLoading(false)
        return
      }

      setLoading(true)
      setMenuError('')

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/public/restaurants/${encodeURIComponent(restaurantId)}/menu`
        )

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? 'Restaurant menu not found.'
              : `Unable to load menu (${response.status}).`
          )
        }

        const data: PublicMenuResponse = await response.json()

        if (!cancelled) setMenuData(data)
      } catch (error) {
        if (!cancelled) {
          setMenuError(
            error instanceof Error ? error.message : 'Something went wrong.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadMenu()

    return () => {
      cancelled = true
    }
  }, [restaurantId])
  const [item, setItem] = useState<MenuItem | null>(null)
  const [size, setSize] = useState(0)
  const [addons, setAddons] = useState<number[]>([])
  const [qty, setQty] = useState(1)
  const open = (i: MenuItem) => { setItem(i); setSize(0); setAddons([]); setQty(1) }
  const q = query.trim().toLowerCase()
  const menu = useMemo<Record<string, MenuItem[]>>(() => {
    if (!menuData) return {}

    const grouped: Record<string, MenuItem[]> = {}

    for (const category of menuData.categories) {
      grouped[category.name] = category.items.map(i => ({
        id: i.id,
        name: i.name,
        desc: i.description ?? '',
        price: Number(i.price),
      }))
    }

    if (menuData.uncategorizedItems.length > 0) {
      grouped['Other'] = menuData.uncategorizedItems.map(i => ({
        id: i.id,
        name: i.name,
        desc: i.description ?? '',
        price: Number(i.price),
      }))
    }

    return grouped
  }, [menuData])
  const found = Object.values(menu).flat().filter(i => `${i.name} ${i.desc}`.toLowerCase().includes(q))
  const unit = item ? item.price + SIZES[size].extra + addons.reduce((n, a) => n + ADDONS[a].extra, 0) : 0
  
  const submit = () => {
    if (!item) return
    const opts = [SIZES[size].label, ...addons.map(a => ADDONS[a].label)].join(', ')
    add({ key: `${item.id}|${opts}`, name: item.name, options: opts, unit }, qty)
    setItem(null)
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-taupe">Loading restaurant menu...</p>
      </div>
    )
  }

  if (menuError || !menuData) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h2 className="text-2xl font-semibold">Menu unavailable</h2>
        <p className="mt-2 text-sm text-taupe">
          {menuError || 'Unable to load restaurant menu.'}
        </p>
        <Button
          className="mt-6"
          onClick={() => window.location.reload()}
        >
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <section className="rounded-card bg-charcoal p-8 text-ivory">
        <p className="text-xs uppercase tracking-widest text-sand">
          Restaurant menu
        </p>
        <h1 className="mt-2 text-4xl md:text-6xl">
          {menuData.restaurant.name}
        </h1>
        <p className="mt-2 max-w-md text-sm text-sand">
          Explore our available dishes and add your favourites to your cart.
        </p>
      </section>

      <div
        role="group"
        aria-label="Order type"
        className="inline-flex rounded-card border border-sand bg-white p-1 text-sm"
      >
        {ORDER_TYPES.map(t => (
          <button
            key={t}
            aria-pressed={type === t}
            onClick={() => setType(t)}
            className={`rounded px-4 py-2 ${type === t ? 'bg-charcoal text-ivory' : ''}`}
          >
            {t}
          </button>
        ))}
      </div>

      {q ? (
        found.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {found.map(i => (
              <ItemCard key={i.id} item={i} onOpen={() => open(i)} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No dishes found"
            description={`Nothing matches “${query}”.`}
          />
        )
      ) : (
        <Tabs
          tabs={Object.entries(menu).map(([c, items]) => ({
            id: c.toLowerCase(),
            label: c,
            content: (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(i => (
                  <ItemCard
                    key={i.id}
                    item={i}
                    onOpen={() => open(i)}
                  />
                ))}
              </div>
            ),
          }))}
        />
      )}

      <Modal
        open={item !== null}
        onClose={() => setItem(null)}
        title={item?.name ?? ''}
      >
        <p className="text-sm text-taupe">{item?.desc}</p>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium">Size</legend>
          {SIZES.map((s, i) => (
            <label
              key={s.label}
              className="mt-1 flex items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name="size"
                checked={size === i}
                onChange={() => setSize(i)}
                className="accent-terracotta"
              />
              {s.label}
              {s.extra > 0 && ` (+${money(s.extra)})`}
            </label>
          ))}
        </fieldset>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium">Extras</legend>
          {ADDONS.map((a, i) => (
            <label
              key={a.label}
              className="mt-1 flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                checked={addons.includes(i)}
                onChange={e =>
                  setAddons(
                    e.target.checked
                      ? [...addons, i]
                      : addons.filter(x => x !== i)
                  )
                }
                className="accent-terracotta"
              />
              {a.label}
              {a.extra > 0 && ` (+${money(a.extra)})`}
            </label>
          ))}
        </fieldset>

        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              aria-label="Decrease quantity"
              className="h-8 w-8 rounded border border-sand"
              onClick={() => setQty(Math.max(1, qty - 1))}
            >
              −
            </button>
            <span aria-live="polite">{qty}</span>
            <button
              aria-label="Increase quantity"
              className="h-8 w-8 rounded border border-sand"
              onClick={() => setQty(qty + 1)}
            >
              +
            </button>
          </div>

          <Button onClick={submit}>
            Add to demo cart · {money(unit * qty)}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
