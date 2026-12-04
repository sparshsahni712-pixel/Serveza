import { ShoppingCart, QrCode, ChefHat, Bell, BookOpen, Boxes, Calculator, Truck, ClipboardList, Users, Gift, UserCog, CalendarDays, BarChart3, Building2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Section } from '../../components/shared/Section'
import { features } from './content'
const icons = [ShoppingCart, QrCode, ChefHat, Bell, BookOpen, Boxes, Calculator, Truck, ClipboardList, Users, Gift, UserCog, CalendarDays, BarChart3, Building2]
export function FeaturesPage() {
  return (<Section eyebrow="Features" title="Everything a restaurant runs on.">
    <p className="-mt-6 mb-10 max-w-xl text-taupe">These are product descriptions. The modules are planned and not yet operational.</p>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map(([t, d], i) => <Card key={t}>{(() => { const Icon = icons[i]; return <div className="flex items-center justify-between"><Icon className="text-terracotta" aria-hidden /><span className="font-heading text-3xl text-sand">{String(i + 1).padStart(2, '0')}</span></div> })()}<h2 className="mt-2 text-2xl">{t}</h2><p className="mt-2 text-sm text-taupe">{d}</p></Card>)}</div></Section>)
}
