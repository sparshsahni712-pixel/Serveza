import { Link } from 'react-router-dom'
import { QrCode } from 'lucide-react'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Accordion } from '../../components/ui/Accordion'
import { Section } from '../../components/shared/Section'
import { PlanCards } from './PlanCards'
import { benefits, faqs, workflow } from './content'
const highlights = [
  ['QR table ordering', 'Guests order from their table.'], ['Kitchen Display System', 'Tickets organised for the line.'],
  ['Multi-branch management', 'One view across every location.'],
]
function PreviewMock() {
  return (<figure><div aria-hidden className="overflow-hidden rounded-card border border-sand bg-white">
    <div className="flex gap-1.5 border-b border-sand bg-ivory px-4 py-3">{[0, 1, 2].map(i => <span key={i} className="h-2.5 w-2.5 rounded-full bg-sand" />)}</div>
    <div className="grid md:grid-cols-[10rem_1fr]"><div className="hidden space-y-2 border-r border-sand p-4 md:block">{['Orders', 'Menu', 'Kitchen', 'Inventory'].map(l => <div key={l} className="rounded bg-ivory px-3 py-2 text-xs">{l}</div>)}</div>
      <div className="grid gap-4 p-5 sm:grid-cols-3">{['New', 'Preparing', 'Ready'].map(c => <div key={c} className="rounded-card border border-sand p-4"><p className="text-xs text-taupe">{c}</p><div className="mt-3 h-2 w-3/4 rounded bg-sand" /><div className="mt-2 h-2 w-1/2 rounded bg-sand" /></div>)}</div></div></div>
    <figcaption className="mt-3 text-xs text-taupe">Illustrative preview, not a live interface.</figcaption></figure>)
}
export function HomePage() {
  return (<>
    <section className="mx-auto max-w-6xl px-5 py-20 md:py-32">
      <Badge>Phase 1 preview</Badge>
      <h1 className="mt-6 max-w-3xl text-5xl md:text-7xl">The Operating System for Modern Restaurants.</h1>
      <p className="mt-6 max-w-xl text-lg text-taupe">Serveza brings ordering, kitchen, floor and back-office together in one calm, considered platform.</p>
      <div className="mt-10 flex flex-wrap gap-4"><ButtonLink to="/register">Get Started</ButtonLink><ButtonLink to="/features" variant="secondary">Explore Features</ButtonLink></div>
    </section>
    <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-20 md:grid-cols-3">
      {highlights.map(([t, d]) => <Card key={t}><h3 className="text-2xl">{t}</h3><p className="mt-2 text-taupe">{d}</p><p className="mt-4 text-xs text-taupe">Planned module</p></Card>)}
    </section>
    <Section tone="white" eyebrow="Product preview" title="One platform for the whole restaurant."><PreviewMock /></Section>
    <Section eyebrow="Workflow" title="From guest to kitchen to floor.">
      <ol className="grid gap-6 md:grid-cols-3">{workflow.map(([t, d], i) => <li key={t} className="border-t border-charcoal pt-4"><p className="font-heading text-4xl text-terracotta">0{i + 1}</p><h3 className="mt-2 text-2xl">{t}</h3><p className="mt-1 text-sm text-taupe">{d}</p></li>)}</ol></Section>
    <Section id="qr" eyebrow="QR ordering" title="Order from the table, no app required.">
      <div className="grid items-center gap-8 md:grid-cols-2"><p className="text-taupe">Guests scan a code at their table, browse the menu and send their order. This describes the planned experience; QR codes are not generated in Phase 1.</p>
        <div aria-hidden className="mx-auto flex h-56 w-40 items-center justify-center rounded-[2rem] border-4 border-charcoal bg-white"><QrCode size={64} className="text-terracotta" /></div></div></Section>
    <Section tone="white" eyebrow="Kitchen workflow" title="A calm line, status by status.">
      <ol className="grid gap-4 sm:grid-cols-4">{['New', 'Accepted', 'Preparing', 'Ready'].map((c, i) => <li key={c} className="rounded-card border border-sand p-4"><span className="text-xs text-taupe">Step {i + 1}</span><p className="font-heading text-2xl">{c}</p></li>)}</ol>
      <p className="mt-4 text-sm text-taupe">See the layout on the <Link to="/demo/kitchen" className="text-terracotta">Kitchen Display demo</Link>.</p></Section>
    <Section eyebrow="Multi-branch" title="Every location, one view.">
      <div className="grid items-center gap-8 md:grid-cols-2"><p className="text-taupe">Compare branches, share menus and keep standards consistent without logging in and out of separate systems. Planned for a later phase.</p>
        <div aria-hidden className="space-y-2">{['Main branch', 'Riverside', 'Airport'].map(b => <div key={b} className="flex justify-between rounded-card border border-sand px-4 py-3 text-sm"><span>{b}</span><span className="text-taupe">Sample</span></div>)}</div></div></Section>
    <Section eyebrow="Benefits" title="Built for owners."><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{benefits.map(([t, d]) => <div key={t}><h3 className="text-2xl">{t}</h3><p className="mt-1 text-sm text-taupe">{d}</p></div>)}</div></Section>
    <Section tone="white" eyebrow="Pricing" title="Simple plans (illustrative)."><PlanCards /><p className="mt-4 text-sm text-taupe">Prices are illustrative only. <Link to="/pricing" className="text-terracotta">See comparison</Link></p></Section>
    <Section eyebrow="FAQ" title="Questions, answered."><Accordion items={faqs} /></Section>
    <section className="on-dark bg-charcoal py-20 text-center"><div className="mx-auto max-w-2xl px-5"><h2 className="text-4xl text-ivory md:text-5xl">Ready to see where Serveza is heading?</h2>
      <div className="mt-8 flex justify-center gap-4"><ButtonLink to="/register">Get Started</ButtonLink><ButtonLink to="/contact" variant="secondary"><span className="text-ivory">Contact us</span></ButtonLink></div></div></section>
  </>)
}
