/** Fictional demo menu. */
export interface MenuItem { id: string; name: string; desc: string; price: number; tag?: string }
export const MENU: Record<string, MenuItem[]> = {
  Starters: [{ id: 's1', name: 'Sample soup', desc: 'A seasonal soup with warm bread.', price: 8 }, { id: 's2', name: 'Sample salad', desc: 'Crisp leaves, herbs and a light dressing.', price: 9.5, tag: 'Vegetarian' }],
  Mains: [{ id: 'm1', name: 'Sample grill', desc: 'Flame-grilled with roasted vegetables.', price: 22, tag: 'Chef pick' }, { id: 'm2', name: 'Sample pasta', desc: 'Fresh pasta with a slow-cooked sauce.', price: 17 }, { id: 'm3', name: 'Sample curry', desc: 'Fragrant and mildly spiced, with rice.', price: 16 }],
  Desserts: [{ id: 'd1', name: 'Sample tart', desc: 'Buttery pastry with seasonal fruit.', price: 9 }, { id: 'd2', name: 'Sample pudding', desc: 'Warm and comforting.', price: 8.5 }],
  Drinks: [{ id: 'k1', name: 'Sample lemonade', desc: 'Freshly squeezed.', price: 4.5 }, { id: 'k2', name: 'Sample iced tea', desc: 'Lightly sweetened.', price: 4 }],
}
export const SIZES = [{ label: 'Regular', extra: 0 }, { label: 'Large', extra: 2 }]
export const ADDONS = [{ label: 'Extra sauce', extra: 1 }, { label: 'Side salad', extra: 3 }, { label: 'Spicy', extra: 0 }]
export const ORDER_TYPES = ['Dine-in', 'Takeaway', 'Delivery'] as const
export type OrderType = (typeof ORDER_TYPES)[number]
export interface CartLine { key: string; name: string; options: string; unit: number; qty: number }
export interface CustomerCtx { add: (l: Omit<CartLine, 'qty'>, qty: number) => void; type: OrderType; setType: (t: OrderType) => void; query: string }
export const money = (n: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
