import { Link } from 'react-router-dom'
export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (<nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-2 text-sm text-taupe">
    {items.map((it, i) => <li key={it.label} className="flex items-center gap-2">
      {it.to && i < items.length - 1 ? <Link to={it.to} className="hover:text-terracotta">{it.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined} className="text-charcoal">{it.label}</span>}
      {i < items.length - 1 && <span aria-hidden>/</span>}</li>)}
  </ol></nav>)
}
