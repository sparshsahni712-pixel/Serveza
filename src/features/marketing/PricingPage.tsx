import { useState } from 'react'
import { Section } from '../../components/shared/Section'
import { Table, type Column } from '../../components/ui/Table'
import { PlanCards } from './PlanCards'
import { Accordion } from '../../components/ui/Accordion'
import { comparison, pricingFaqs } from './content'
type Row = (typeof comparison)[number]
const cols: Column<Row>[] = ['Feature', 'Starter', 'Growth', 'Enterprise'].map((h, i) => ({ key: h, header: h, render: r => r[i] }))
export function PricingPage() {
  const [yearly, setYearly] = useState(false)
  return (<Section eyebrow="Pricing" title="Plans for every kind of restaurant.">
    <p className="-mt-6 mb-8 text-sm text-taupe">Illustrative pricing only. No payments are connected.</p>
    <div role="group" aria-label="Billing period" className="mb-8 inline-flex rounded-card border border-sand bg-white p-1 text-sm">
      {([['Monthly', false], ['Yearly (20% off)', true]] as const).map(([l, v]) => <button key={l} aria-pressed={yearly === v} onClick={() => setYearly(v)} className={`rounded px-4 py-2 ${yearly === v ? 'bg-charcoal text-ivory' : ''}`}>{l}</button>)}</div>
    <PlanCards yearly={yearly} />
    <h2 className="mb-4 mt-16 text-3xl">Compare plans</h2><Table columns={cols} rows={comparison} rowKey={r => r[0]} caption="Plan comparison" />
    <h2 className="mb-4 mt-16 text-3xl">Pricing FAQ</h2><Accordion items={pricingFaqs} /></Section>)
}
