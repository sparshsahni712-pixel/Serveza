import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
export interface NavItem { to: string; label: string; end?: boolean }
export type Tone = 'light' | 'dark' | 'sand'
const tones: Record<Tone, { aside: string; active: string; hover: string }> = {
  light: { aside: 'bg-white border-sand', active: 'bg-terracotta text-white', hover: 'hover:bg-sand' },
  dark: { aside: 'on-dark bg-charcoal border-charcoal text-ivory', active: 'bg-terracotta text-white', hover: 'hover:bg-taupe/40' },
  sand: { aside: 'bg-sand border-taupe', active: 'bg-charcoal text-ivory', hover: 'hover:bg-ivory' },
}
export function Sidebar({ brand, items, open, onClose, tone = 'light' }: { brand: string; items: NavItem[]; open: boolean; onClose: () => void; tone?: Tone }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onClose])
  const t = tones[tone]
  const links = (
    <nav aria-label="Application" className="flex flex-col gap-1 p-4">
      {items.map(i => <NavLink key={i.to} to={i.to} end={i.end} onClick={onClose}
        className={({ isActive }) => `rounded-card px-3 py-2 text-sm ${isActive ? t.active : t.hover}`}>{i.label}</NavLink>)}
    </nav>
  )
  const head = <p className="px-5 py-4 font-heading text-2xl font-bold">{brand}</p>
  return (
    <>
      <aside className={`hidden w-64 shrink-0 border-r md:block ${t.aside}`}>{head}{links}</aside>
      {open && <div className="fixed inset-0 z-40 md:hidden">
        <div className="absolute inset-0 bg-charcoal/50" onClick={onClose} />
        <aside className={`absolute left-0 top-0 h-full w-72 overflow-y-auto ${t.aside}`}>
          <div className="flex items-center justify-between pr-3">{head}<button aria-label="Close navigation" onClick={onClose}><X /></button></div>{links}
        </aside></div>}
    </>
  )
}
