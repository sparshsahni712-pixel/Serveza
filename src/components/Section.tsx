import type { ReactNode } from 'react'
export function Section({ eyebrow, title, children, tone, id }: { eyebrow?: string; title: string; children: ReactNode; tone?: 'white'; id?: string }) {
  return (<section id={id} className={`${tone === 'white' ? 'bg-white' : ''} py-16 md:py-24`}><div className="fade-in mx-auto max-w-6xl px-5">
    {eyebrow && <p className="text-xs font-medium uppercase tracking-widest text-terracotta">{eyebrow}</p>}
    <h2 className="mt-2 max-w-2xl text-4xl md:text-5xl">{title}</h2><div className="mt-10">{children}</div></div></section>)
}
