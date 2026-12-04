import { useState } from 'react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
interface Tbl { n: string; status: string; guests: number; items: string[] }
const TABLES: Tbl[] = [
  { n: 'T1', status: 'Occupied', guests: 2, items: ['2× Sample soup', '2× Sample pasta'] }, { n: 'T2', status: 'Ready to serve', guests: 4, items: ['4× Sample grill'] },
  { n: 'T3', status: 'Free', guests: 0, items: [] }, { n: 'T4', status: 'Bill requested', guests: 3, items: ['3× Sample tart'] },
]
const READY = [['#1036', 'Table 5', 'Sample salad'], ['#1035', 'Parcel P10', 'Sample grill']]
const PARCELS = [['P10', 'Sample customer A', 'Ready'], ['P11', 'Sample customer B', 'Preparing']]
const ALERTS = ['Table 2: order ready to serve', 'Table 4: bill requested', 'Kitchen: parcel P10 ready']
const H = ({ children }: { children: string }) => <h2 className="mb-3 text-2xl">{children}</h2>
export function WaiterHome() {
  const [t, setT] = useState<Tbl | null>(null)
  const [done, setDone] = useState<string[]>([])
  const toggle = (p: string) => setDone(d => (d.includes(p) ? d.filter(x => x !== p) : [...d, p]))
  return (<>
    <p role="note" className="rounded-card border border-sand bg-white p-3 text-xs text-taupe">Sample data. Buttons change this page only; nothing is processed or saved.</p>
    <section aria-label="Summary" className="grid grid-cols-3 gap-3 text-center">{[['Tables', '4'], ['Ready', '2'], ['Parcels', '2']].map(([k, v]) => <Card key={k} className="p-3"><p className="font-heading text-3xl">{v}</p><p className="text-xs text-taupe">{k}</p></Card>)}</section>
    <section id="tables" className="scroll-mt-4"><H>Assigned tables</H><div className="grid grid-cols-2 gap-3">{TABLES.map(x => <button key={x.n} onClick={() => setT(x)} className="rounded-card border border-sand bg-white p-4 text-left hover:border-terracotta">
      <p className="font-heading text-3xl">{x.n}</p><p className="mt-1 text-xs text-taupe">{x.status}</p></button>)}</div></section>
    <section id="ready" className="scroll-mt-4"><H>Ready orders</H><div className="space-y-3">{READY.map(([o, w, i]) => <Card key={o} className="flex items-center justify-between p-4"><div><p className="font-medium">{o} · {w}</p><p className="text-sm text-taupe">{i}</p></div><Badge>Ready</Badge></Card>)}</div></section>
    <section id="parcels" className="scroll-mt-4"><H>Parcel handover</H><div className="space-y-3">{PARCELS.map(([p, c, s]) => <Card key={p} className="p-4"><div className="flex items-center justify-between"><p className="font-medium">{p} · {c}</p><Badge>{done.includes(p) ? 'Handed over' : s}</Badge></div>
      <div className="mt-3"><Button variant="secondary" disabled={s !== 'Ready'} onClick={() => toggle(p)}>{done.includes(p) ? 'Undo handover (demo)' : s === 'Ready' ? 'Mark handed over (demo)' : 'Not ready yet'}</Button></div></Card>)}</div></section>
    <section id="alerts" className="scroll-mt-4"><H>Notifications</H><ul className="space-y-2">{ALERTS.map(a => <li key={a} className="rounded-card border border-sand bg-white p-3 text-sm">{a}</li>)}</ul></section>
    <section id="profile" className="scroll-mt-4"><H>Profile</H><Card><div className="space-y-4"><Input label="Name" defaultValue="Sample waiter" /><Input label="Section" defaultValue="Main hall" /><p className="text-xs text-taupe">Demo fields. Nothing is saved.</p></div></Card></section>
    <Modal open={t !== null} onClose={() => setT(null)} title={t ? `Table ${t.n}` : ''}>
      <p className="text-sm text-taupe">{t?.status} · {t?.guests} guests (sample)</p>
      {t?.items.length ? <ul className="mt-3 list-disc pl-5 text-sm">{t.items.map(i => <li key={i}>{i}</li>)}</ul> : <p className="mt-3 text-sm">No active order.</p>}</Modal></>)
}
