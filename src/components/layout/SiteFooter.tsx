import { Link } from 'react-router-dom'
import { marketingNav } from '../../config/nav'
export function SiteFooter() {
  return (<footer className="on-dark bg-charcoal py-12 text-sm text-sand"><div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-3">
    <div><p className="font-heading text-2xl text-ivory">Serveza</p><p>Manage. Order. Serve.</p></div>
    <nav aria-label="Footer"><ul className="space-y-2">{[...marketingNav, { to: '/login', label: 'Log in' }, { to: '/demo', label: 'Layout demos' }].map(n => <li key={n.to}><Link to={n.to} className="hover:text-ivory">{n.label}</Link></li>)}</ul></nav>
    <div><p>Contact: use the <Link to="/contact" className="underline">contact page</Link></p><p className="mt-2 text-taupe">Early preview. Features shown are planned.</p></div></div></footer>)
}
