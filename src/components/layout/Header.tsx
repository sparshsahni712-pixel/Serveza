import type { ReactNode } from 'react'
import { Menu } from 'lucide-react'
import type { Tone } from './Sidebar'
const bg: Record<Tone, string> = { light: 'bg-ivory border-sand', dark: 'on-dark bg-charcoal text-ivory border-charcoal', sand: 'bg-sand/40 border-taupe' }
export function Header({ onMenu, title, tone = 'light', children }: { onMenu: () => void; title?: string; tone?: Tone; children?: ReactNode }) {
  return (<header className={`flex items-center gap-3 border-b px-4 py-3 ${bg[tone]}`}>
    <button className="md:hidden" aria-label="Open navigation" onClick={onMenu}><Menu /></button>
    {title && <p className="hidden font-heading text-xl sm:block">{title}</p>}
    <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div></header>)
}
