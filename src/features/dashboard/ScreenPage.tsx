import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Modal, ConfirmDialog } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Field'
import { Table, type Column } from '../../components/ui/Table'
import { EmptyState, ErrorState, LoadingState } from '../../components/shared/States'
import type { ScreenDef } from './screens'
type View = 'data' | 'loading' | 'empty' | 'error'
const VIEWS: View[] = ['data', 'loading', 'empty', 'error']
/** Data-driven demo screen. All changes live in component state and are lost on reload. */
export function ScreenPage({ title, def }: { title: string; def: ScreenDef }) {
  const cols = def.columns ?? []
  const initial = (def.fields ?? []).map(f => f[1])
  const [view, setView] = useState<View>('data')
  const [q, setQ] = useState('')
  const [f, setF] = useState('All')
  const [rows, setRows] = useState<string[][]>(def.rows ?? [])
  const [sel, setSel] = useState<string[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState<string[]>([])
  const [err, setErr] = useState('')
  const [removing, setRemoving] = useState(false)
  const [note, setNote] = useState('')
  const [vals, setVals] = useState(initial)
  const fc = def.filterCol
  const opts = fc === undefined ? [] : ['All', ...Array.from(new Set(rows.map(r => r[fc])))]
  const shown = rows.filter(r => (fc === undefined || f === 'All' || r[fc] === f) && r.join(' ').toLowerCase().includes(q.toLowerCase()))
  const columns: Column<string[]>[] = [
    ...cols.map((c, i) => ({ key: c, header: c, render: (r: string[]) => (i === def.badgeCol ? <Badge>{r[i]}</Badge> : r[i]) })),
    { key: 'details', header: '', render: r => <button className="text-terracotta underline" aria-label={`Details for ${r[0]}`} onClick={() => setSel(r)}>Details</button> },
  ]
  const openAdd = () => { setDraft(cols.map(() => '')); setErr(''); setAdding(true) }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!draft[0]?.trim()) { setErr(`Enter a value for ${cols[0]}`); return }
    setRows([draft, ...rows]); setAdding(false); setNote('Added to the sample data on this page. Demo only: nothing is saved.')
  }
  return (
    <div className="fade-in space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl md:text-5xl">{title}</h1><p className="mt-1 text-sm text-taupe">{def.blurb} <span className="text-charcoal">Sample data.</span></p></div>
        <div className="flex flex-wrap items-center gap-3">
          {def.link && <Link to={def.link[1]} className="text-sm text-terracotta underline">{def.link[0]}</Link>}
          {def.action && cols.length > 0 && <Button onClick={openAdd}>{def.action} (demo)</Button>}</div>
      </div>
      <div role="group" aria-label="Preview state (demo)" className="flex flex-wrap items-center gap-2 text-xs text-taupe">Preview state:
        {VIEWS.map(v => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`rounded-full border px-3 py-1 capitalize ${view === v ? 'border-charcoal bg-charcoal text-ivory' : 'border-sand'}`}>{v}</button>)}</div>
      {note && <p role="status" className="rounded-card border border-sand bg-white p-3 text-sm">{note}</p>}
      {view === 'loading' && <LoadingState />}
      {view === 'error' && <ErrorState message="Sample error state." onRetry={() => setView('data')} />}
      {view === 'empty' && <EmptyState title="No data yet" description="This is how an empty screen will look." />}
      {view === 'data' && <>
        {def.kpis && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{def.kpis.map(([k, v]) => <Card key={k}><p className="text-sm text-taupe">{k}</p><p className="mt-2 font-heading text-4xl">{v}</p></Card>)}</div>}
        {def.pipeline && <section aria-label="Order pipeline (sample)"><ol className="grid gap-3 sm:grid-cols-5">{def.pipeline.map(([l, n], i) => <li key={l} className="rounded-card border border-taupe bg-white p-4"><p className="text-xs text-taupe">Stage {i + 1}</p><p className="font-heading text-3xl">{n}</p><p className="text-sm">{l}</p></li>)}</ol></section>}
        {def.bars && <Card><p className="text-sm text-taupe">Last 7 days (sample)</p><div role="img" aria-label="Sample bar chart" className="mt-4 flex h-40 items-end gap-3">
          {def.bars.map(([l, h]) => <div key={l} className="flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t bg-terracotta" style={{ height: `${h}%` }} /><span className="text-xs text-taupe">{l}</span></div>)}</div></Card>}
        {def.health && <Card><h2 className="text-2xl">Service status (sample)</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2">{def.health.map(([k, v]) => <li key={k} className="flex justify-between rounded border border-sand px-3 py-2 text-sm"><span>{k}</span><Badge>{v}</Badge></li>)}</ul></Card>}
        {def.fields && <Card><p className="mb-4 text-sm text-taupe">Editable for demonstration. Changes stay on this page only and are not saved.</p>
          <div className="grid gap-4 sm:grid-cols-2">{def.fields.map(([l], i) => <Input key={l} label={l} value={vals[i]} onChange={e => setVals(vals.map((v, j) => (j === i ? e.target.value : v)))} />)}</div>
          <div className="mt-6 flex gap-3"><Button onClick={() => setNote('Kept on this page only (demo). Reloading resets it.')}>Save (demo)</Button><Button variant="secondary" onClick={() => { setVals(initial); setNote('') }}>Reset</Button></div></Card>}
        {def.columns && <div className="space-y-4"><h2 className="text-3xl">{def.tableTitle}</h2>
          <div className="flex flex-wrap items-end gap-3"><div className="w-full sm:w-64"><Input label="Search" placeholder="Type to filter" value={q} onChange={e => setQ(e.target.value)} /></div>
            {opts.length > 0 && <div className="w-full sm:w-48"><Select label="Filter" value={f} onChange={e => setF(e.target.value)} options={opts.map(o => ({ value: o, label: o }))} /></div>}</div>
          {shown.length ? <Table columns={columns} rows={shown} rowKey={r => r.join('|')} caption={def.tableTitle ?? title} /> : <EmptyState title="No matches" description="Try a different search or filter." />}</div>}
      </>}
      <Modal open={sel !== null} onClose={() => setSel(null)} title={sel?.[0] ?? ''}>
        <dl className="space-y-2 text-sm">{sel && cols.map((c, i) => <div key={c} className="flex justify-between gap-4 border-b border-sand pb-2"><dt className="text-taupe">{c}</dt><dd>{sel[i]}</dd></div>)}</dl>
        <p className="mt-4 text-xs text-taupe">Sample details. Editing a row is not available.</p>
        <div className="mt-4"><Button variant="secondary" onClick={() => setRemoving(true)}>Remove row (demo)</Button></div></Modal>
      <ConfirmDialog open={removing} onClose={() => setRemoving(false)} title="Remove this row?" description="This only removes it from the sample data on this page." confirmLabel="Remove"
        onConfirm={() => { setRows(rows.filter(r => r !== sel)); setSel(null); setNote('Row removed from the sample data (demo).') }} />
      <Modal open={adding} onClose={() => setAdding(false)} title={def.action ?? 'Add'}>
        <form onSubmit={submit} noValidate className="space-y-4"><p className="text-xs text-taupe">Demo form. The new row is added to this page only and is not saved.</p>
          {cols.map((c, i) => <Input key={c} label={c} value={draft[i] ?? ''} error={i === 0 ? err : undefined} onChange={e => setDraft(draft.map((v, j) => (j === i ? e.target.value : v)))} />)}
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit">Add row (demo)</Button></div></form></Modal>
    </div>
  )
}
