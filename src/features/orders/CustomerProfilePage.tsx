import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { EmptyState } from '../../components/shared/States'
export function CustomerProfilePage() {
  const [v, setV] = useState({ name: 'Sample guest', email: 'guest@example.com', phone: 'Sample number', address: 'Sample address' })
  const [saved, setSaved] = useState(false)
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => { setSaved(false); setV({ ...v, [k]: e.target.value }) }
  return (<div className="space-y-8"><div><h1 className="text-4xl">My profile</h1><p className="text-sm text-taupe">Sample profile, Edits stay on this page only. Accounts are unavailable until a later phase.</p></div>
    <Card><div className="grid gap-4 sm:grid-cols-2"><Input label="Name" value={v.name} onChange={set('name')} /><Input label="Email" type="email" value={v.email} onChange={set('email')} /><Input label="Phone" value={v.phone} onChange={set('phone')} /><Input label="Delivery address" value={v.address} onChange={set('address')} /></div>
      <div className="mt-6 flex items-center gap-4"><Button onClick={() => setSaved(true)}>Save (demo)</Button>{saved && <p role="status" className="text-sm text-taupe">Kept on this page only. Reloading resets it.</p>}</div></Card>
    <section><h2 className="mb-3 text-3xl">Order history</h2><EmptyState title="No orders yet" description="Your past orders would appear here." /></section>
    <Link to="/demo/customer" className="text-sm text-terracotta underline">Back to menu</Link></div>)
}
