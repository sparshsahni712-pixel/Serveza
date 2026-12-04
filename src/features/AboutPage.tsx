import { Section } from '../../components/shared/Section'
const blocks = [['Vision', 'Restaurants that run calmly, so teams can focus on hospitality.'], ['Mission', 'Simplify restaurant operations with one considered, easy-to-use platform.'],
  ['Product philosophy', 'Fewer screens, clear hierarchy, and nothing that pretends to work when it does not.'], ['Why Serveza exists', 'Restaurants juggle disconnected tools. Serveza exists to bring ordering, kitchen, floor and back-office together.']]
export function AboutPage() {
  return (<Section eyebrow="About" title="Simplifying restaurant operations."><div className="grid gap-10 md:grid-cols-2">{blocks.map(([t, d]) => <div key={t} className="border-t border-charcoal pt-4"><h2 className="text-3xl">{t}</h2><p className="mt-2 text-taupe">{d}</p></div>)}</div></Section>)
}
