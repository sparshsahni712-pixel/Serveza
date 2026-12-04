import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'
import { Button } from '../ui/Button'
const box = 'flex flex-col items-center gap-3 rounded-card border border-dashed border-sand p-10 text-center'
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return <div role="status" className={box}><Loader2 className="animate-spin text-terracotta" /><p className="text-sm text-taupe">{label}</p></div>
}
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className={box}><Inbox className="text-taupe" /><h3 className="text-2xl">{title}</h3>{description && <p className="max-w-md text-sm text-taupe">{description}</p>}{action}</div>
}
export function ErrorState({ title = 'Something went wrong', message, onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  return <div role="alert" className={box}><AlertTriangle className="text-terracotta" /><h3 className="text-2xl">{title}</h3>{message && <p className="text-sm text-taupe">{message}</p>}
    {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}</div>
}
