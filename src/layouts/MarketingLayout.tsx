import { SkipLink } from '../components/shared/SkipLink'
import { useEffect, useRef, useState } from 'react'
import { useRouteFocus } from '../hooks/useRouteFocus'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { marketingNav } from '../config/nav'
import { SiteFooter } from '../components/layout/SiteFooter'
import { ButtonLink } from '../components/ui/Button'
export function MarketingLayout() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  useRouteFocus()
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open])
  return (
    <div className="flex min-h-screen flex-col"><SkipLink />
      <header className="sticky top-0 z-20 border-b border-sand bg-ivory">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="font-heading text-2xl font-bold">Serveza</Link>
          <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
            {marketingNav.map(n => <NavLink key={n.to} to={n.to} className="text-sm hover:text-terracotta">{n.label}</NavLink>)}
            <Link to="/login" className="text-sm">Log in</Link>
            <ButtonLink to="/register">Get Started</ButtonLink>
          </nav>
          <button ref={toggle} className="md:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && <nav aria-label="Mobile" className="flex flex-col gap-4 border-t border-sand px-5 py-4 md:hidden" onClick={() => setOpen(false)}>
          {marketingNav.map(n => <Link key={n.to} to={n.to}>{n.label}</Link>)}
          <Link to="/login">Log in</Link>
        </nav>}
      </header>
      <main id="main" tabIndex={-1} className="focus:outline-none flex-1"><Outlet /></main>
      <SiteFooter />
    </div>
  )
}
