import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'

type Category = {
id: string
name: string
description: string | null
sort_order: number
is_active: boolean
}

type MenuItem = {
id: string
category_id: string | null
category_name?: string | null
name: string
description: string | null
price: number | string
image_url: string | null
is_available: boolean
preparation_time_minutes: number | null
}

const currency = (value: number | string) =>
new Intl.NumberFormat('en-IN', {
style: 'currency',
currency: 'INR',
maximumFractionDigits: 2,
}).format(Number(value) || 0)

export default function MenuPage() {
const [categories, setCategories] = useState<Category[]>([])
const [items, setItems] = useState<MenuItem[]>([])
const [search, setSearch] = useState('')
const [categoryFilter, setCategoryFilter] = useState('')
const [loading, setLoading] = useState(true)
const [saving, setSaving] = useState(false)
const [error, setError] = useState('')
const [notice, setNotice] = useState('')
const [showItemForm, setShowItemForm] = useState(false)
const [showCategoryForm, setShowCategoryForm] = useState(false)
const [editingItem, setEditingItem] = useState<MenuItem | null>(null)

const [itemForm, setItemForm] = useState({
name: '',
description: '',
categoryId: '',
price: '',
imageUrl: '',
preparationTimeMinutes: '',
isAvailable: true,
})

const [categoryName, setCategoryName] = useState('')
const [categoryDescription, setCategoryDescription] = useState('')

const restaurantId = localStorage.getItem('serveza.restaurantId')

const request = useCallback(
async (path: string, options: RequestInit = {}) => {
if (!restaurantId) {
throw new Error('Restaurant not selected. Please sign in again.')
}

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Restaurant-Id': restaurantId,
      ...(options.headers || {}),
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.error || 'Request failed')
  }

  return data
},
[restaurantId],

)

const loadData = useCallback(async () => {
setLoading(true)
setError('')

try {
  const [categoryData, itemData] = await Promise.all([
    request('/api/tenant/menu/categories'),
    request('/api/tenant/menu/items'),
  ])

  setCategories(categoryData.categories || [])
  setItems(itemData.items || [])
} catch (err) {
  setError(err instanceof Error ? err.message : 'Could not load menu')
} finally {
  setLoading(false)
}

}, [request])

useEffect(() => {
void loadData()
}, [loadData])

const resetItemForm = () => {
setItemForm({
name: '',
description: '',
categoryId: '',
price: '',
imageUrl: '',
preparationTimeMinutes: '',
isAvailable: true,
})
setEditingItem(null)
setShowItemForm(false)
}

const startEdit = (item: MenuItem) => {
setEditingItem(item)
setItemForm({
name: item.name,
description: item.description || '',
categoryId: item.category_id || '',
price: String(item.price),
imageUrl: item.image_url || '',
preparationTimeMinutes:
item.preparation_time_minutes == null
? ''
: String(item.preparation_time_minutes),
isAvailable: item.is_available,
})
setShowItemForm(true)
}

const saveItem = async (event: React.FormEvent<HTMLFormElement>) => {
event.preventDefault()
setSaving(true)
setError('')
setNotice('')

const price = Number(itemForm.price)
const preparationTime =
  itemForm.preparationTimeMinutes.trim() === ''
    ? null
    : Number(itemForm.preparationTimeMinutes)

if (!Number.isFinite(price) || price < 0) {
  setError('Enter a valid price.')
  setSaving(false)
  return
}

if (
  preparationTime !== null &&
  (!Number.isInteger(preparationTime) ||
    preparationTime < 0 ||
    preparationTime > 1440)
) {
  setError('Preparation time must be between 0 and 1440 minutes.')
  setSaving(false)
  return
}

const payload = {
  name: itemForm.name.trim(),
  description: itemForm.description.trim() || null,
  categoryId: itemForm.categoryId || null,
  price,
  imageUrl: itemForm.imageUrl.trim() || null,
  preparationTimeMinutes: preparationTime,
  isAvailable: itemForm.isAvailable,
}

try {
  if (editingItem) {
    await request(`/api/tenant/menu/items/${editingItem.id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    setNotice('Menu item updated successfully.')
  } else {
    await request('/api/tenant/menu/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setNotice('Menu item created successfully.')
  }

  resetItemForm()
  await loadData()
} catch (err) {
  setError(err instanceof Error ? err.message : 'Could not save menu item')
} finally {
  setSaving(false)
}

}

const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
event.preventDefault()
setSaving(true)
setError('')
setNotice('')

try {
  await request('/api/tenant/menu/categories', {
    method: 'POST',
    body: JSON.stringify({
      name: categoryName.trim(),
      description: categoryDescription.trim() || null,
      sortOrder: categories.length,
    }),
  })

  setCategoryName('')
  setCategoryDescription('')
  setShowCategoryForm(false)
  setNotice('Category created successfully.')
  await loadData()
} catch (err) {
  setError(err instanceof Error ? err.message : 'Could not create category')
} finally {
  setSaving(false)
}

}

const toggleAvailability = async (item: MenuItem) => {
setError('')
setNotice('')

try {
  await request(`/api/tenant/menu/items/${item.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isAvailable: !item.is_available }),
  })
  setNotice(`${item.name} availability updated.`)
  await loadData()
} catch (err) {
  setError(err instanceof Error ? err.message : 'Could not update item')
}

}

const deleteItem = async (item: MenuItem) => {
if (
!window.confirm(
`Delete "${item.name}"? This cannot be undone.`,
)
) {
return
}

setError('')
setNotice('')

try {
  await request(`/api/tenant/menu/items/${item.id}`, {
    method: 'DELETE',
  })
  setNotice('Menu item deleted.')
  await loadData()
} catch (err) {
  setError(err instanceof Error ? err.message : 'Could not delete item')
}

}

const filteredItems = items.filter((item) => {
const matchesSearch =
item.name.toLowerCase().includes(search.toLowerCase()) ||
(item.description || '').toLowerCase().includes(search.toLowerCase())

const matchesCategory =
  !categoryFilter || item.category_id === categoryFilter

return matchesSearch && matchesCategory

})

const availableCount = items.filter((item) => item.is_available).length

return (
<main className="space-y-6 p-4 md:p-6">
<header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
<div>
<p className="text-sm font-medium text-orange-700">RESTAURANT OPERATIONS</p>
<h1 className="text-3xl font-semibold text-stone-900">Menu Management</h1>
<p className="mt-1 text-sm text-stone-500">
Manage your restaurant menu, categories and availability.
</p>
</div>

    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => setShowCategoryForm(!showCategoryForm)}
        className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100"
      >
        + Category
      </button>
      <button
        onClick={() => {
          resetItemForm()
          setShowItemForm(true)
        }}
        className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
      >
        + Add menu item
      </button>
    </div>
  </header>

  {error && (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      {error}
    </div>
  )}

  {notice && (
    <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
      {notice}
    </div>
  )}

  <section className="grid gap-4 sm:grid-cols-3">
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">Total menu items</p>
      <p className="mt-2 text-3xl font-semibold">{items.length}</p>
    </div>
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">Available items</p>
      <p className="mt-2 text-3xl font-semibold">{availableCount}</p>
    </div>
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">Categories</p>
      <p className="mt-2 text-3xl font-semibold">{categories.length}</p>
    </div>
  </section>

  {showCategoryForm && (
    <form onSubmit={saveCategory} className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Create category</h2>
      <input
        required
        minLength={2}
        maxLength={100}
        value={categoryName}
        onChange={(e) => setCategoryName(e.target.value)}
        placeholder="Category name"
        className="w-full rounded-lg border border-stone-300 px-3 py-2"
      />
      <textarea
        maxLength={1000}
        value={categoryDescription}
        onChange={(e) => setCategoryDescription(e.target.value)}
        placeholder="Description (optional)"
        className="w-full rounded-lg border border-stone-300 px-3 py-2"
      />
      <div className="flex gap-2">
        <button disabled={saving} className="rounded-lg bg-stone-900 px-4 py-2 text-white disabled:opacity-50">
          {saving ? 'Saving...' : 'Save category'}
        </button>
        <button type="button" onClick={() => setShowCategoryForm(false)} className="rounded-lg border px-4 py-2">
          Cancel
        </button>
      </div>
    </form>
  )}

  {showItemForm && (
    <form onSubmit={saveItem} className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-lg font-semibold">
        {editingItem ? 'Edit menu item' : 'Add menu item'}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Item name *</span>
          <input
            required
            minLength={2}
            maxLength={150}
            value={itemForm.name}
            onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2"
            placeholder="Paneer Tikka"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Category</span>
          <select
            value={itemForm.categoryId}
            onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2"
          >
            <option value="">Uncategorised</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Price (INR) *</span>
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={itemForm.price}
            onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2"
            placeholder="199"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Preparation time (minutes)</span>
          <input
            type="number"
            min="0"
            max="1440"
            step="1"
            value={itemForm.preparationTimeMinutes}
            onChange={(e) => setItemForm({ ...itemForm, preparationTimeMinutes: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2"
            placeholder="15"
          />
        </label>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium">Image URL (HTTPS)</span>
          <input
            type="url"
            value={itemForm.imageUrl}
            onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2"
            placeholder="https://example.com/image.jpg"
          />
        </label>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium">Description</span>
          <textarea
            maxLength={2000}
            value={itemForm.description}
            onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2"
            placeholder="Describe the dish..."
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={itemForm.isAvailable}
          onChange={(e) => setItemForm({ ...itemForm, isAvailable: e.target.checked })}
        />
        Available for ordering
      </label>

      <div className="flex flex-wrap gap-2">
        <button disabled={saving} className="rounded-lg bg-stone-900 px-4 py-2 text-white disabled:opacity-50">
          {saving ? 'Saving...' : editingItem ? 'Update item' : 'Create item'}
        </button>
        <button type="button" onClick={resetItemForm} className="rounded-lg border px-4 py-2">
          Cancel
        </button>
      </div>
    </form>
  )}

  <section className="space-y-4">
    <div className="flex flex-col gap-3 sm:flex-row">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search menu items..."
        className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2"
      />
      <select
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value)}
        className="rounded-lg border border-stone-300 bg-white px-3 py-2"
      >
        <option value="">All categories</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>{category.name}</option>
        ))}
      </select>
      <button onClick={() => void loadData()} className="rounded-lg border px-4 py-2 hover:bg-stone-100">
        Refresh
      </button>
    </div>

    {loading ? (
      <div className="rounded-xl border bg-white p-10 text-center text-stone-500">
        Loading menu...
      </div>
    ) : filteredItems.length === 0 ? (
      <div className="rounded-xl border border-dashed bg-white p-10 text-center">
        <h3 className="font-semibold text-stone-800">No menu items found</h3>
        <p className="mt-1 text-sm text-stone-500">
          Add your first menu item or change your search.
        </p>
      </div>
    ) : (
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div className="divide-y divide-stone-100">
          {filteredItems.map((item) => (
            <article key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="h-20 w-20 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-stone-100 text-xs text-stone-400">
                  No image
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-stone-900">{item.name}</h3>
                  <span className={`rounded-full px-2 py-1 text-xs ${item.is_available ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-600'}`}>
                    {item.is_available ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-stone-500">
                  {item.category_name || 'Uncategorised'}
                  {item.preparation_time_minutes != null
                    ? ` · ${item.preparation_time_minutes} min`
                    : ''}
                </p>
                {item.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-stone-600">{item.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <strong className="mr-2 text-lg">{currency(item.price)}</strong>
                <button onClick={() => void toggleAvailability(item)} className="rounded-lg border px-3 py-2 text-sm hover:bg-stone-50">
                  {item.is_available ? 'Disable' : 'Enable'}
                </button>
                <button onClick={() => startEdit(item)} className="rounded-lg border px-3 py-2 text-sm hover:bg-stone-50">
                  Edit
                </button>
                <button onClick={() => void deleteItem(item)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    )}
  </section>
</main>

)
}
