import { useOutletContext, useParams } from 'react-router-dom'
import type { AppConfig } from '../../config/apps'
import { ErrorState } from '../../components/shared/States'
import { ScreenPage } from './ScreenPage'
import { screens } from './screens'
import { StaffPage } from './StaffPage'
import { OrdersPage } from './OrdersPage'
import MenuPage from './MenuPage'
import { TaxSettingsPage } from './TaxSettingsPage'
export function SectionPage() {
  const cfg = useOutletContext<AppConfig>()
  const { section = '' } = useParams()
if (cfg.key === 'admin' && section === 'orders') return <OrdersPage />
if (cfg.key === 'admin' && section === 'menu') return <MenuPage />
  if (cfg.key === 'admin' && section === 'staff') return <StaffPage />
    if (cfg.key === 'admin' && section === 'settings') return <TaxSettingsPage />
  const item = cfg.nav.find(i => i.path === section)
  const def = screens[cfg.key]?.[section]
  if (!item || !def) return <ErrorState title="Section not found" message="This section does not exist in the layout demo." />
  return <ScreenPage key={`${cfg.key}/${section}`} title={item.label} def={def} />
}
