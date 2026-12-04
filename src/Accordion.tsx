import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
export function Accordion({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (<div className="divide-y divide-sand border-y border-sand">{items.map(([q, a], i) => (
    <div key={q}><h3><button aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left font-body text-base font-medium">
      {q}<ChevronDown size={18} className={`shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} /></button></h3>
      <div id={`faq-${i}`} hidden={open !== i} className="pb-5 text-sm text-taupe">{a}</div></div>))}</div>)
}
