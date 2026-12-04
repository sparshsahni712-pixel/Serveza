export const features: [string, string][] = [
  ['Online Ordering', 'Branded ordering for pickup and delivery, built around your menu.'], ['QR Table Ordering', 'Guests scan, browse and order from their table.'],
  ['Kitchen Display System', 'Orders organised by status and station for the line.'], ['Waiter Management', 'Table assignments and ready-order alerts on a phone.'],
  ['Menu Management', 'Categories, items and availability in one place.'], ['Inventory Management', 'Track ingredients and stock levels across branches.'],
  ['Recipe and Food Cost Management', 'Link recipes to ingredients to understand margin.'], ['Supplier Management', 'Keep supplier details and catalogues organised.'],
  ['Purchase Management', 'Raise and follow purchase orders from one place.'], ['Customer CRM', 'A clear picture of regular guests and their history.'],
  ['Loyalty and Rewards', 'Reward returning guests with simple programmes.'], ['Staff Management', 'Roles, permissions and shifts for your team.'],
  ['Table Reservations', 'Manage bookings against your floor plan.'], ['Analytics and Reporting', 'Sales and performance reports owners can act on.'],
  ['Multi-Branch Management', 'Run every location from a single account.'],
]
export const workflow: [string, string][] = [['Customer', 'A guest orders from the table or online.'], ['Kitchen', 'The order appears on the right station, in order.'], ['Waiter', 'Staff are told when it is ready to serve.']]
export const benefits: [string, string][] = [['Less friction', 'Fewer steps between guest, kitchen and floor.'], ['One source of truth', 'Orders, stock and staff in one system.'], ['Clearer margins', 'Understand cost per dish and per branch.'], ['Room to grow', 'Add branches without adding complexity.']]
export const faqs: [string, string][] = [
  ['Is Serveza available today?', 'Not yet. This website is an early foundation; the product modules are planned.'],
  ['Are the prices final?', 'No. Pricing shown here is illustrative only.'], ['Can I manage several branches?', 'Multi-branch management is a core goal of the platform.'],
  ['Does it need special hardware?', 'The goal is to work on devices restaurants already own, such as phones, tablets and screens.'], ['How do I get started?', 'Use Contact to say hello. Sign-up is not connected yet.'],
]
export interface Plan { name: string; monthly: number | null; blurb: string; featured?: boolean; perks: string[] }
export const plans: Plan[] = [
  { name: 'Starter', monthly: 29, blurb: 'For a single restaurant getting started.', perks: ['1 branch', 'QR ordering', 'Menu management', 'Basic reports'] },
  { name: 'Growth', monthly: 79, featured: true, blurb: 'For busy restaurants that want the full floor and kitchen.', perks: ['Up to 5 branches', 'Kitchen Display System', 'Inventory', 'CRM and loyalty'] },
  { name: 'Enterprise', monthly: null, blurb: 'For groups with custom needs.', perks: ['Unlimited branches', 'Advanced analytics', 'Supplier portal', 'Priority support'] },
]
export const comparison: [string, string, string, string][] = [
  ['Branches', '1', 'Up to 5', 'Unlimited'], ['QR table ordering', 'Yes', 'Yes', 'Yes'], ['Kitchen Display System', '—', 'Yes', 'Yes'],
  ['Inventory and recipes', '—', 'Yes', 'Yes'], ['Customer CRM and loyalty', '—', 'Yes', 'Yes'], ['Supplier portal', '—', '—', 'Yes'], ['Support', 'Email', 'Priority email', 'Dedicated'],
]
export const pricingFaqs: [string, string][] = [
  ['Are these prices real?', 'No. All pricing is illustrative while Serveza is in its foundation phase.'],
  ['Can I change plans later?', 'Plan changes are planned as part of a later phase. Nothing can be purchased today.'],
  ['Is there a free trial?', 'Not at the moment. Sign-up and billing are not connected.'],
]
