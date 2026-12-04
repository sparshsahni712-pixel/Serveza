import type { ReactNode } from 'react'
import { EmptyState } from '../shared/States'
export interface Column<T> { key: string; header: string; render: (row: T) => ReactNode }
/** Scrolls horizontally inside its own container so the page never overflows. */
export function Table<T>({ columns, rows, rowKey, caption }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; caption: string }) {
  if (!rows.length) return <EmptyState title="Nothing to show yet" />
  return (
    <div className="overflow-x-auto rounded-card border border-sand bg-white">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-ivory"><tr>{columns.map(c => <th key={c.key} scope="col" className="px-4 py-3 font-medium">{c.header}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={rowKey(r)} className="border-t border-sand">{columns.map(c => <td key={c.key} className="px-4 py-3">{c.render(r)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
