import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { demoLinks } from '../../config/apps'
export function DemoIndexPage() {
  return (<div className="mx-auto max-w-6xl px-5 py-16"><h1 className="text-5xl">Layout demonstrations</h1>
    <p className="mt-3 max-w-xl text-taupe">Visual shells for the six Serveza experiences. None of them contains working features.</p>
    <div className="mt-10 grid gap-5 md:grid-cols-3">{demoLinks.map(l => <Link key={l.to} to={l.to}><Card className="h-full hover:border-terracotta"><h2 className="text-2xl">{l.label}</h2><p className="mt-2 text-sm text-taupe">{l.d}</p></Card></Link>)}</div></div>)
}
