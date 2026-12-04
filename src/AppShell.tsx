import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from '../components/layout/Sidebar'
import { Header } from '../components/layout/Header'
import { Dropdown } from '../components/ui/Dropdown'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { Modal } from '../components/ui/Modal'
import { Button } from '../components/ui/Button'
import { SkipLink } from '../components/shared/SkipLink'
import { useRouteFocus } from '../hooks/useRouteFocus'
import type { AppConfig } from '../config/apps'
const BRANCHES = ['Main branch', 'Riverside', 'Airport']
const NOTES: Record<string, string[]> = {
  admin: ['Low stock: Sample olive oil', 'Reservation request for 19:30', 'Sample supplier order shipped'],
  super: ['Sample Diner subscription overdue', 'New support ticket #301', 'Sample Group added a branch'],
  supplier: ['Purchase order PO-2041 confirmed', 'Sample Café requested a delivery change', 'Invoice reminder'],
}
const MAIN: Record<NonNullable<AppConfig['tone']>, string> = { light: '', dark: 'bg-white', sand: 'bg-sand/20' }
const btn = 'flex items-center gap-1 rounded-card border border-sand bg-white px-3 py-2 text-sm text-charcoal hover:bg-sand'
/** One shell for Restaurant Admin, Super Admin and Supplier Portal; each supplies its own AppConfig, tone and header. */
export function AppShell({ config }: { config: AppConfig }) {
  const [open, setOpen] = useState(false)
  const [branch, setBranch] = useState(BRANCHES[0])
  const [alerts, setAlerts] = useState(false)
  const [read, setRead] = useState(false)
  const { pathname } = useLocation()
  useRouteFocus()
  const tone = config.tone ?? 'light'
  const notes = NOTES[config.key] ?? []
  const seg = pathname.replace(config.base, '').split('/').filter(Boolean)[0] ?? ''
  const current = config.nav.find(i => i.path === seg)?.label ?? 'Not found'
  const items = config.nav.map(i => ({ to: i.path ? `${config.base}/${i.path}` : config.base, label: i.label, end: !i.path }))
  return (
    <div className="flex min-h-screen">
      <SkipLink />
      <Sidebar tone={tone} brand={config.brand} items={items} open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setOpen(true)} title={config.headerTitle} tone={tone}>
          {config.branchSelector && <Dropdown label={branch} ariaLabel={`Branch selector, current: ${branch}`} items={BRANCHES.map(b => ({ label: b, onSelect: () => setBranch(b) }))} />}
          <button className={btn} onClick={() => setAlerts(true)} aria-label={`Notifications, ${read ? 'none' : notes.length} unread`}>Alerts
            {!read && <span className="ml-1 rounded-full bg-terracotta px-1.5 text-xs text-white">{notes.length}</span>}</button>
          <Dropdown label="Profile" ariaLabel="Profile menu" align="right" items={[{ label: 'Account (needs sign-in, unavailable)', disabled: true }, { label: 'Back to demo index', to: '/demo' }, { label: 'Back to website', to: '/' }]} />
        </Header>
        <main id="main" tabIndex={-1} className={`flex-1 p-5 focus:outline-none md:p-8 ${MAIN[tone]}`}>
          <Breadcrumbs items={[{ label: 'Demo', to: '/demo' }, { label: config.label, to: config.base }, { label: current }]} />
          <div className="mt-6"><Outlet context={config} /></div>
        </main>
      </div>
      <Modal open={alerts} onClose={() => setAlerts(false)} title="Notifications">
        <p className="text-xs text-taupe">Sample notifications. Read state lasts until you reload.</p>
        <ul className="mt-3 divide-y divide-sand text-sm">{notes.map(n => <li key={n} className={`py-3 ${read ? 'text-taupe' : ''}`}>{n}</li>)}</ul>
        <div className="mt-4"><Button onClick={() => setRead(true)} disabled={read}>Mark all as read</Button></div></Modal>
    </div>
  )
}
