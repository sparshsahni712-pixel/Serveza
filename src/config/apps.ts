export interface AppConfig { headerTitle?: string; tone?: 'light' | 'dark' | 'sand'; key: string; base: string; brand: string; label: string; branchSelector?: boolean; nav: { path: string; label: string }[] }
const n = (label: string, path?: string) => ({ label, path: path ?? label.toLowerCase().replace(/ & /g, '-').replace(/\s+/g, '-') })
export const adminApp: AppConfig = { key: 'admin', base: '/demo/admin', brand: 'Serveza', label: 'Restaurant Admin', headerTitle: 'Sample Restaurant', branchSelector: true,
  nav: [n('Dashboard', ''), n('Orders'), n('Menu'), n('Tables & QR', 'tables-qr'), n('Kitchen'), n('Waiters'), n('Inventory'), n('Suppliers'), n('Customers'), n('Staff'),
    n('Reservations'),n('Branches') ,n('Expenses'), n('Analytics'), n('Reports'), n('Settings'), n('Billing')] }
export const superApp: AppConfig = { key: 'super', base: '/demo/super', brand: 'Serveza Platform', label: 'Super Admin', headerTitle: 'Platform console', tone: 'dark',
  nav: [n('Platform overview', ''), n('Restaurants'), n('Subscriptions'), n('Platform analytics', 'analytics'), n('Support'), n('Audit log'), n('Global settings', 'settings')] }
export const supplierApp: AppConfig = { key: 'supplier', base: '/demo/supplier', brand: 'Serveza Suppliers', label: 'Supplier Portal', headerTitle: 'Sample Supplies Ltd · Supplier portal', tone: 'sand',
  nav: [n('Dashboard', ''), n('Product catalogue', 'catalogue'), n('Purchase orders', 'purchase-orders'), n('Order status', 'order-status'), n('Purchase history', 'history'), n('Supplier profile', 'profile')] }
export const demoLinks = [
  { to: adminApp.base, label: 'Restaurant Admin', headerTitle: 'Sample Restaurant', d: 'Sidebar, header, breadcrumbs and module placeholders.' },
  { to: '/demo/customer', label: 'Customer Ordering', d: 'Menu browsing shell with search, categories and cart panel.' },
  { to: '/demo/kitchen', label: 'Kitchen Display', d: 'Four-column board shell for mobile, tablet and desktop.' },
  { to: '/demo/waiter', label: 'Waiter Mobile', d: 'Mobile-first shell for tables, ready orders and parcels.' },
  { to: superApp.base, label: 'Super Admin', headerTitle: 'Platform console', tone: 'dark', d: 'Platform-level navigation and placeholders.' },
  { to: supplierApp.base, label: 'Supplier Portal', headerTitle: 'Sample Supplies Ltd · Supplier portal', tone: 'sand', d: 'Catalogue, purchase orders and profile placeholders.' },
]
