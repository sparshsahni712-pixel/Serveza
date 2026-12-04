import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
const base = 'inline-flex items-center justify-center rounded-card px-5 py-3 text-sm font-medium transition-colors disabled:opacity-50'
const variants = {
  primary: 'bg-terracotta text-white hover:bg-charcoal',
  secondary: 'border border-charcoal text-charcoal hover:bg-charcoal hover:text-ivory',
}
type Variant = keyof typeof variants
export function Button({ variant = 'primary', loading = false, className = '', children, disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return <button className={`${base} ${variants[variant]} ${className}`} disabled={disabled || loading} aria-busy={loading} {...p}>{loading && <Loader2 size={16} className="mr-2 animate-spin" />}{children}</button>
}
export function ButtonLink({ to, variant = 'primary', children }: { to: string; variant?: Variant; children: ReactNode }) {
  return <Link to={to} className={`${base} ${variants[variant]}`}>{children}</Link>
}
