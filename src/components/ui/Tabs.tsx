import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
export interface TabItem { id: string; label: string; content: ReactNode }
export function Tabs({ tabs }: { tabs: TabItem[] }) {
  const [active, setActive] = useState(tabs[0]?.id)
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const onKey = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1
    const n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1
    if (n < 0) return
    e.preventDefault()
    setActive(tabs[n].id); refs.current[tabs[n].id]?.focus()
  }
  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-sand">
        {tabs.map((t, i) => <button key={t.id} ref={el => { refs.current[t.id] = el }} role="tab" id={`tab-${t.id}`} aria-selected={active === t.id} aria-controls={`panel-${t.id}`}
          tabIndex={active === t.id ? 0 : -1} onClick={() => setActive(t.id)} onKeyDown={e => onKey(e, i)}
          className={`whitespace-nowrap px-4 py-3 text-sm ${active === t.id ? 'border-b-2 border-terracotta font-medium' : 'text-taupe hover:text-charcoal'}`}>{t.label}</button>)}
      </div>
      {tabs.map(t => <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={active !== t.id} className="pt-6">{t.content}</div>)}
    </div>
  )
}
