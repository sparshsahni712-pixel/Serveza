import { useState } from 'react'
import { Select } from '../../components/ui/Field'
const COLUMNS = ['New', 'Accepted', 'Preparing', 'Ready'] as const
type Col = (typeof COLUMNS)[number]
interface Order { no: string; where: string; mins: number; station: string; priority?: boolean; items: string[]; col: Col }
const TARGET = 12
const INITIAL: Order[] = [
  { no: '#1044', where: 'Table 4', mins: 1, station: 'Grill', priority: true, items: ['2× Sample grill', '1× Sample salad'], col: 'New' },
  { no: '#1043', where: 'Parcel P12', mins: 2, station: 'Fry', items: ['3× Sample fries'], col: 'New' },
  { no: '#1042', where: 'Table 9', mins: 4, station: 'Cold', items: ['2× Sample soup'], col: 'Accepted' },
  { no: '#1041', where: 'Table 2', mins: 6, station: 'Grill', items: ['1× Sample grill', '1× Sample curry'], col: 'Accepted' },
  { no: '#1040', where: 'Parcel P11', mins: 9, station: 'Grill', priority: true, items: ['2× Sample curry'], col: 'Preparing' },
  { no: '#1039', where: 'Table 7', mins: 14, station: 'Fry', items: ['1× Sample pasta'], col: 'Preparing' },
  { no: '#1038', where: 'Table 1', mins: 8, station: 'Dessert', items: ['2× Sample tart'], col: 'Preparing' },
  { no: '#1036', where: 'Table 5', mins: 11, station: 'Cold', items: ['1× Sample salad'], col: 'Ready' },
  { no: '#1035', where: 'Parcel P10', mins: 12, station: 'Grill', items: ['1× Sample grill'], col: 'Ready' },
]
const STATIONS = ['All', 'Grill', 'Fry', 'Cold', 'Dessert']
export function KitchenBoard() {
  const [station, setStation] = useState('All')
  const [orders, setOrders] = useState(INITIAL)
  const advance = (no: string) => setOrders(os => os.flatMap(o => o.no !== no ? [o] : o.col === 'Ready' ? [] : [{ ...o, col: COLUMNS[COLUMNS.indexOf(o.col) + 1] }]))
  return (<div>
    <p role="note" className="mb-4 rounded-card border border-taupe p-3 text-sm text-sand">Layout demonstration with sample orders. Buttons move cards between columns on this page only; timers are static and nothing is received or processed.</p>
    <div className="mb-6 flex max-w-md flex-wrap items-end gap-3 text-ivory"><div className="w-48 text-ivory"><Select label="Station" value={station} onChange={e => setStation(e.target.value)} options={STATIONS.map(s => ({ value: s, label: s }))} /></div>
      <button onClick={() => setOrders(INITIAL)} className="rounded border border-sand px-3 py-3 text-sm hover:bg-sand hover:text-charcoal">Reset demo</button></div>
    <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-4">
      {COLUMNS.map(c => { const list = orders.filter(o => o.col === c && (station === 'All' || o.station === station))
        return (<section key={c} aria-labelledby={`col-${c}`} className="w-[85vw] shrink-0 snap-center rounded-card bg-[#2f2c27] p-4 md:w-auto">
          <h2 id={`col-${c}`} className="flex items-baseline justify-between text-2xl">{c}<span className="text-sm text-sand">{list.length}</span></h2>
          <div className="mt-4 space-y-3">{list.length === 0 && <p className="rounded-card border border-dashed border-taupe p-4 text-center text-sm text-sand">No orders</p>}
            {list.map(o => { const late = o.mins > TARGET
              return (<article key={o.no} className={`rounded-card bg-ivory p-4 text-charcoal ${o.priority ? 'border-l-4 border-terracotta' : ''}`}>
                <div className="flex items-center justify-between"><p className="font-medium">{o.no} · {o.where}</p>{o.priority && <span className="text-xs font-medium text-terracotta">Priority</span>}</div>
                <ul className="mt-2 text-sm">{o.items.map(i => <li key={i}>{i}</li>)}</ul>
                <div className="mt-3 flex items-center justify-between text-xs text-taupe"><span>Station: {o.station}</span><span className={late ? 'font-medium text-terracotta' : ''}>{o.mins} min{late ? ' · late' : ''}</span></div>
                <div role="img" aria-label={`${o.mins} of ${TARGET} minutes (sample timer)`} className="mt-2 h-1.5 rounded bg-sand"><div className={`h-full rounded ${late ? 'bg-terracotta' : 'bg-taupe'}`} style={{ width: `${Math.min(100, (o.mins / TARGET) * 100)}%` }} /></div>
                <button onClick={() => advance(o.no)} className="mt-3 w-full rounded border border-charcoal px-3 py-2 text-xs hover:bg-charcoal hover:text-ivory">{o.col === 'Ready' ? `Clear ${o.no} (demo)` : `Move ${o.no} to ${COLUMNS[COLUMNS.indexOf(o.col) + 1]} (demo)`}</button></article>) })}</div></section>) })}
    </div></div>)
}
