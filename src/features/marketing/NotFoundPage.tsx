import { ButtonLink } from '../../components/ui/Button'
export function NotFoundPage() {
  return (<div className="mx-auto max-w-xl px-5 py-28 text-center"><p className="text-sm uppercase tracking-widest text-terracotta">404</p>
    <h1 className="mt-2 text-5xl">Page not found</h1><p className="mt-3 text-taupe">The page you are looking for does not exist.</p><div className="mt-8"><ButtonLink to="/">Back home</ButtonLink></div></div>)
}
