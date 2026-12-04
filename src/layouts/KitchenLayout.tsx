import { SkipLink } from '../components/shared/SkipLink'
import { Link, Outlet } from 'react-router-dom'
export function KitchenLayout() {
  return (<div className="on-dark min-h-screen bg-charcoal text-ivory"><SkipLink />
    <header className="flex items-center justify-between px-4 py-4 md:px-8"><p className="font-heading text-2xl font-bold">Serveza Kitchen</p>
      <Link to="/demo" className="text-sm text-sand underline">Demo index</Link></header>
    <main id="main" tabIndex={-1} className="focus:outline-none px-4 pb-10 md:px-8"><Outlet /></main></div>)
}
