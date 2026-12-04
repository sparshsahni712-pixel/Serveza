/** Sample data for the demo screens. Every value is fictional and visual only. */
export interface ScreenDef {
  blurb: string; kpis?: [string, string][]; bars?: [string, number][]; fields?: [string, string][]
  pipeline?: [string, number][]; health?: [string, string][]
  tableTitle?: string; columns?: string[]; rows?: string[][]; filterCol?: number; badgeCol?: number
  action?: string; link?: [string, string]
}
const days: [string, number][] = [['Mon', 55], ['Tue', 48], ['Wed', 62], ['Thu', 70], ['Fri', 92], ['Sat', 100], ['Sun', 78]]
export const screens: Record<string, Record<string, ScreenDef>> = {
  admin: {
    '': { blurb: 'Today at a glance.', kpis: [['Orders today', '142'], ['Revenue', '$4,860'], ['Open tables', '11 / 24'], ['Low stock', '6 items']], bars: days, tableTitle: 'Recent orders',
      columns: ['Order', 'Type', 'Status', 'Total'], rows: [['#1042', 'Dine-in', 'Preparing', '$48.50'], ['#1041', 'Takeaway', 'Ready', '$22.00'], ['#1040', 'Delivery', 'Delivered', '$36.90'], ['#1039', 'Dine-in', 'Paid', '$61.20']], badgeCol: 2 },
    orders: { blurb: 'All orders across channels.', tableTitle: 'Orders', columns: ['Order', 'Type', 'Status', 'Table / customer', 'Total', 'Time'], filterCol: 2, badgeCol: 2, action: 'New order',
      rows: [['#1042', 'Dine-in', 'Preparing', 'Table 4', '$48.50', '19:42'], ['#1041', 'Takeaway', 'Ready', 'Sample customer A', '$22.00', '19:38'], ['#1040', 'Delivery', 'Delivered', 'Sample customer B', '$36.90', '19:15'], ['#1039', 'Dine-in', 'Paid', 'Table 9', '$61.20', '19:02'], ['#1038', 'Dine-in', 'New', 'Table 2', '$27.40', '18:55'], ['#1037', 'Takeaway', 'Cancelled', 'Sample customer C', '$15.00', '18:40']] },
    menu: { blurb: 'Items, categories and availability.', tableTitle: 'Menu items', columns: ['Item', 'Category', 'Price', 'Availability'], filterCol: 1, badgeCol: 3, action: 'Add item',
      rows: [['Sample soup', 'Starters', '$8.00', 'Available'], ['Sample salad', 'Starters', '$9.50', 'Available'], ['Sample grill', 'Mains', '$22.00', 'Available'], ['Sample pasta', 'Mains', '$17.00', 'Sold out'], ['Sample tart', 'Desserts', '$9.00', 'Available'], ['Sample lemonade', 'Drinks', '$4.50', 'Hidden']] },
    'tables-qr': { blurb: 'Floor plan and table codes. QR generation is planned for a later phase.', tableTitle: 'Tables', columns: ['Table', 'Seats', 'Zone', 'Status', 'QR code'], filterCol: 2, badgeCol: 3,
      rows: [['T1', '2', 'Window', 'Free', 'Planned'], ['T2', '4', 'Window', 'Occupied', 'Planned'], ['T3', '4', 'Main hall', 'Reserved', 'Planned'], ['T4', '6', 'Main hall', 'Occupied', 'Planned'], ['T5', '2', 'Terrace', 'Free', 'Planned']] },
    kitchen: { blurb: 'Station load overview.', link: ['Open Kitchen Display demo', '/demo/kitchen'], tableTitle: 'Stations', columns: ['Station', 'Open tickets', 'Avg prep time', 'Staff on duty'], rows: [['Grill', '4', '11 min', '2'], ['Cold', '2', '6 min', '1'], ['Fry', '3', '8 min', '1'], ['Dessert', '1', '5 min', '1']] },
    waiters: { blurb: 'Floor team and section assignments.', tableTitle: 'Waiters', columns: ['Waiter', 'Section', 'Tables', 'Status'], filterCol: 3, badgeCol: 3, action: 'Assign section',
      rows: [['Sample waiter A', 'Window', 'T1–T3', 'On shift'], ['Sample waiter B', 'Main hall', 'T4–T8', 'On shift'], ['Sample waiter C', 'Terrace', 'T9–T12', 'Break'], ['Sample waiter D', '—', '—', 'Off']] },
    inventory: { blurb: 'Stock levels and reorder points.', kpis: [['Items tracked', '128'], ['Low stock', '6'], ['Out of stock', '1']], tableTitle: 'Ingredients', columns: ['Ingredient', 'In stock', 'Unit', 'Reorder level', 'Status'], filterCol: 4, badgeCol: 4, action: 'Add ingredient',
      rows: [['Sample flour', '42', 'kg', '20', 'OK'], ['Sample olive oil', '6', 'L', '10', 'Low'], ['Sample tomatoes', '18', 'kg', '15', 'OK'], ['Sample cream', '0', 'L', '5', 'Out'], ['Sample rice', '30', 'kg', '12', 'OK']] },
    suppliers: { blurb: 'Supplier directory.', tableTitle: 'Suppliers', columns: ['Supplier', 'Category', 'Last order', 'Status'], filterCol: 1, badgeCol: 3, action: 'Add supplier',
      rows: [['Sample Farms Ltd', 'Produce', '2 days ago', 'Active'], ['Sample Dairy Co', 'Dairy', '5 days ago', 'Active'], ['Sample Butchers', 'Meat', '12 days ago', 'Paused'], ['Sample Beverages', 'Drinks', '1 day ago', 'Active']] },
    customers: { blurb: 'Guest directory and loyalty tiers.', tableTitle: 'Customers', columns: ['Customer', 'Visits', 'Last visit', 'Tier'], filterCol: 3, badgeCol: 3,
      rows: [['Sample guest A', '14', 'Yesterday', 'Gold'], ['Sample guest B', '6', '1 week ago', 'Silver'], ['Sample guest C', '2', '3 weeks ago', 'New'], ['Sample guest D', '21', 'Today', 'Gold']] },
    staff: { blurb: 'Team, roles and shifts.', tableTitle: 'Staff', columns: ['Name', 'Role', 'Shift', 'Status'], filterCol: 1, badgeCol: 3, action: 'Invite staff',
      rows: [['Sample person A', 'Manager', 'Day', 'Active'], ['Sample person B', 'Chef', 'Evening', 'Active'], ['Sample person C', 'Waiter', 'Evening', 'Active'], ['Sample person D', 'Waiter', 'Day', 'Invited']] },
    reservations: { blurb: 'Bookings for today.', tableTitle: 'Reservations', columns: ['Time', 'Guest', 'Party', 'Table', 'Status'], filterCol: 4, badgeCol: 4, action: 'New reservation',
      rows: [['18:00', 'Sample guest A', '2', 'T1', 'Confirmed'], ['19:00', 'Sample guest B', '4', 'T3', 'Confirmed'], ['19:30', 'Sample guest C', '6', 'T4', 'Pending'], ['20:15', 'Sample guest D', '3', 'T5', 'Cancelled']] },
    expenses: { blurb: 'Operating costs this month.', kpis: [['This month', '$18,240'], ['Largest category', 'Ingredients']], tableTitle: 'Expenses', columns: ['Date', 'Category', 'Description', 'Amount'], filterCol: 1, action: 'Add expense',
      rows: [['01 Dec', 'Ingredients', 'Sample produce delivery', '$1,240'], ['01 Dec', 'Utilities', 'Sample electricity', '$420'], ['28 Nov', 'Payroll', 'Sample weekly payroll', '$5,600'], ['27 Nov', 'Maintenance', 'Sample equipment repair', '$310']] },
    analytics: { blurb: 'Sales and performance trends.', kpis: [['Weekly revenue', '$31,400'], ['Avg order value', '$34.20'], ['Table turnover', '2.6x']], bars: days },
    reports: { blurb: 'Exportable reports. Generation is planned.', tableTitle: 'Reports', columns: ['Report', 'Period', 'Format', 'Status'], badgeCol: 3, action: 'Generate report',
      rows: [['Daily sales', 'Today', 'PDF', 'Sample'], ['Inventory valuation', 'This month', 'CSV', 'Sample'], ['Staff hours', 'Last week', 'CSV', 'Sample']] },
    settings: { blurb: 'Restaurant profile and preferences.', fields: [['Restaurant name', 'Sample Restaurant'], ['Currency', 'USD'], ['Time zone', 'Sample zone'], ['Service charge', '10%']] },
    billing: { blurb: 'Plan and invoices.', kpis: [['Current plan', 'Growth (sample)'], ['Next renewal', '—']], tableTitle: 'Invoices', columns: ['Invoice', 'Date', 'Amount', 'Status'], badgeCol: 3,
      rows: [['INV-003', '01 Dec', '$79.00', 'Sample paid'], ['INV-002', '01 Nov', '$79.00', 'Sample paid']] },
  },
  super: {
    '': { blurb: 'Platform health at a glance.', kpis: [['Restaurants', '248'], ['Active subscriptions', '231'], ['Open tickets', '17'], ['Orders today', '18,420']], bars: days,
      health: [['Web app', 'Operational'], ['Ordering', 'Operational'], ['Payments', 'Not connected'], ['Email', 'Not connected']], tableTitle: 'Newest restaurants', columns: ['Restaurant', 'Plan', 'Joined'], rows: [['Sample Bistro', 'Growth', '01 Dec'], ['Sample Group', 'Enterprise', '29 Nov'], ['Sample Café', 'Starter', '27 Nov']] },
    restaurants: { blurb: 'All tenants on the platform.', tableTitle: 'Restaurants', columns: ['Restaurant', 'Plan', 'Branches', 'Status'], filterCol: 1, badgeCol: 3, action: 'Add restaurant',
      rows: [['Sample Bistro', 'Growth', '3', 'Active'], ['Sample Café', 'Starter', '1', 'Active'], ['Sample Group', 'Enterprise', '14', 'Active'], ['Sample Diner', 'Starter', '1', 'Suspended']] },
    subscriptions: { blurb: 'Plan distribution and renewals.', kpis: [['Starter', '120'], ['Growth', '96'], ['Enterprise', '15']], tableTitle: 'Upcoming renewals', columns: ['Restaurant', 'Plan', 'Renews', 'Status'], badgeCol: 3,
      rows: [['Sample Bistro', 'Growth', '05 Dec', 'Scheduled'], ['Sample Café', 'Starter', '09 Dec', 'Scheduled'], ['Sample Diner', 'Starter', '—', 'Overdue']] },
    analytics: { blurb: 'Platform-wide usage.', kpis: [['Weekly orders', '112,800'], ['Active branches', '402']], bars: days },
    support: { blurb: 'Support requests from restaurants.', tableTitle: 'Tickets', columns: ['Ticket', 'Restaurant', 'Subject', 'Priority', 'Status'], filterCol: 4, badgeCol: 4,
      rows: [['#301', 'Sample Bistro', 'Menu not updating', 'High', 'Open'], ['#300', 'Sample Café', 'Question about plans', 'Low', 'Open'], ['#298', 'Sample Group', 'Branch setup help', 'Medium', 'Resolved']] },
    'audit-log': { blurb: 'Record of administrative actions.', tableTitle: 'Audit log', columns: ['Time', 'Actor', 'Action', 'Target'], filterCol: 2,
      rows: [['01 Dec 10:12', 'Sample admin A', 'Suspended', 'Sample Diner'], ['30 Nov 16:40', 'Sample admin B', 'Changed plan', 'Sample Café'], ['29 Nov 09:05', 'Sample admin A', 'Created', 'Sample Group']] },
    settings: { blurb: 'Platform-wide configuration.', fields: [['Platform name', 'Serveza'], ['Default currency', 'USD'], ['Support hours', 'Sample hours'], ['Maintenance mode', 'Off']] },
  },
  supplier: {
    '': { blurb: 'Your orders and deliveries.', pipeline: [['Pending', 2], ['Confirmed', 3], ['Packing', 1], ['In transit', 2], ['Delivered', 14]], kpis: [['Open purchase orders', '5'], ['Products listed', '64'], ['Deliveries due', '2'], ['Invoices pending', '3']], tableTitle: 'Latest orders', columns: ['Order', 'Restaurant', 'Status', 'Total'], badgeCol: 2,
      rows: [['PO-2041', 'Sample Bistro', 'Confirmed', '$1,240'], ['PO-2040', 'Sample Café', 'Shipped', '$560'], ['PO-2039', 'Sample Group', 'Delivered', '$3,100']] },
    catalogue: { blurb: 'Products you offer to restaurants.', tableTitle: 'Products', columns: ['Product', 'Category', 'Unit price', 'Availability'], filterCol: 1, badgeCol: 3, action: 'Add product',
      rows: [['Sample tomatoes', 'Produce', '$2.40 / kg', 'In stock'], ['Sample cream', 'Dairy', '$3.10 / L', 'Limited'], ['Sample flour', 'Dry goods', '$1.20 / kg', 'In stock'], ['Sample olive oil', 'Oils', '$7.80 / L', 'Out of stock']] },
    'purchase-orders': { blurb: 'Open the details of any order.', tableTitle: 'Purchase orders', columns: ['Order', 'Restaurant', 'Items', 'Total', 'Status'], filterCol: 4, badgeCol: 4,
      rows: [['PO-2041', 'Sample Bistro', '12', '$1,240', 'Confirmed'], ['PO-2040', 'Sample Café', '5', '$560', 'Shipped'], ['PO-2038', 'Sample Group', '30', '$3,100', 'Pending'], ['PO-2036', 'Sample Diner', '4', '$210', 'Cancelled']] },
    'order-status': { blurb: 'Where each order is in its journey.', pipeline: [['Pending', 2], ['Confirmed', 3], ['Packing', 1], ['In transit', 2], ['Delivered', 14]], tableTitle: 'Order status', columns: ['Order', 'Stage', 'Expected', 'Status'], filterCol: 1, badgeCol: 3,
      rows: [['PO-2041', 'Packing', '03 Dec', 'On track'], ['PO-2040', 'In transit', '02 Dec', 'On track'], ['PO-2038', 'Awaiting confirmation', '05 Dec', 'Delayed']] },
    history: { blurb: 'Completed orders.', tableTitle: 'Purchase history', columns: ['Order', 'Restaurant', 'Date', 'Total', 'Status'], filterCol: 1, badgeCol: 4,
      rows: [['PO-2039', 'Sample Group', '28 Nov', '$3,100', 'Delivered'], ['PO-2035', 'Sample Bistro', '22 Nov', '$980', 'Delivered'], ['PO-2031', 'Sample Café', '15 Nov', '$420', 'Delivered']] },
    profile: { blurb: 'Your supplier details.', fields: [['Company', 'Sample Supplies Ltd'], ['Contact name', 'Sample contact'], ['Delivery regions', 'Sample region'], ['Payment terms', '30 days']] },
  },
}
