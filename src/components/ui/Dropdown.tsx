import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
export interface MenuItem { label: string; to?: string; onSelect?: () => void; disabled?: boolean }
const ITEM = '[role=menuitem]:not(:disabled)'
export function Dropdown({ label, items, align = 'left', ariaLabel }: { label: ReactNode; items: MenuItem[]; align?: 'left' | 'right'; ariaLabel?: string }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', away)
    root.current?.querySelector<HTMLElement>(ITEM)?.focus()
    return () => document.removeEventListener('mousedown', away)
  }, [open])
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); return }
    const els = [...(root.current?.querySelectorAll<HTMLElement>(ITEM) ?? [])]
    const i = els.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') { e.preventDefault(); els[(i + 1) % els.length]?.focus() }
    if (e.key === 'Home') { e.preventDefault(); els[0]?.focus() }
    if (e.key === 'End') { e.preventDefault(); els[els.length - 1]?.focus() }
    if (e.key === 'ArrowUp') { e.preventDefault(); els[(i - 1 + els.length) % els.length]?.focus() }
  }
  return (
    <div ref={root} className="relative" onKeyDown={onKey} onBlur={e => { if (open && !root.current?.contains(e.relatedTarget as Node | null)) setOpen(false) }}>
      <button ref={btn} aria-haspopup="menu" aria-expanded={open} aria-label={ariaLabel} onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 rounded-card border border-sand bg-white px-3 py-2 text-sm text-charcoal hover:bg-sand">{label}<ChevronDown size={14} /></button>
      {open && <div role="menu" className={`absolute z-30 mt-2 min-w-48 rounded-card border border-sand bg-white p-1 shadow-sm ${align === 'right' ? 'right-0' : 'left-0'}`}>
        {items.map(it => <button key={it.label} role="menuitem" disabled={it.disabled} className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-ivory disabled:text-taupe disabled:hover:bg-transparent"
          onClick={() => { setOpen(false); btn.current?.focus(); it.onSelect?.(); if (it.to) navigate(it.to) }}>{it.label}</button>)}
      </div>}
    </div>
  )
}
