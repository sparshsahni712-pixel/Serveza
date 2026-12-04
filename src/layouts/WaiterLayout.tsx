import { SkipLink } from '../components/shared/SkipLink'
import { Link, Outlet } from 'react-router-dom'
const tabs = [['tables', 'Tables'], ['ready', 'Ready'], ['parcels', 'Parcels'], ['alerts', 'Alerts'], ['profile', 'Profile']]
export function WaiterLayout() {
  return (<div className="mx-auto flex min-h-screen max-w-md flex-col bg-ivory"><SkipLink />
    <header className="flex items-center justify-between border-b border-sand px-4 py-3"><Link to="/demo/waiter" className="font-heading text-2xl font-bold">Serveza</Link><Link to="/demo" className="text-sm underline">Demo index</Link></header>
    <main id="main" tabIndex={-1} className="focus:outline-none flex-1 space-y-8 p-4 pb-24"><Outlet /></main>
    <nav aria-label="Sections" className="fixed bottom-0 z-10 flex w-full max-w-md border-t border-sand bg-white">
      {tabs.map(([id, l]) => <a key={id} href={`#${id}`} className="flex-1 py-4 text-center text-xs hover:bg-sand">{l}</a>)}</nav></div>)
}
