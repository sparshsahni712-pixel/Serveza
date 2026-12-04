import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { plans } from './content'
export function PlanCards({ yearly = false }: { yearly?: boolean }) {
  return (<div className="grid gap-6 md:grid-cols-3">{plans.map(p => (
    <Card key={p.name} className={`flex flex-col ${p.featured ? 'border-terracotta' : ''}`}>
      <h3 className="text-3xl">{p.name}</h3><p className="mt-1 text-sm text-taupe">{p.blurb}</p>
      <p className="mt-6 font-heading text-5xl">{p.monthly === null ? 'Custom' : `$${yearly ? Math.round(p.monthly * 0.8) : p.monthly}`}
        {p.monthly !== null && <span className="font-body text-sm text-taupe"> /month{yearly ? ', billed yearly' : ''}</span>}</p>
      <ul className="mt-6 flex-1 space-y-2 text-sm">{p.perks.map(k => <li key={k}>• {k}</li>)}</ul>
      <div className="mt-8"><ButtonLink to={p.monthly === null ? '/contact' : '/register'} variant={p.featured ? 'primary' : 'secondary'}>{p.monthly === null ? 'Contact us' : 'Get Started'}</ButtonLink></div></Card>))}</div>)
}
