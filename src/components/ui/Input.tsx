import { forwardRef, type InputHTMLAttributes } from 'react'
type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }
export const Input = forwardRef<HTMLInputElement, Props>(({ label, error, id, ...p }, ref) => {
  const inputId = id ?? p.name ?? label
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="text-sm font-medium">{label}</label>
      <input ref={ref} id={inputId} aria-invalid={!!error} aria-describedby={error ? `${inputId}-err` : undefined}
        className={`w-full rounded-card border bg-white px-4 py-3 text-sm text-charcoal ${error ? 'border-terracotta' : 'border-sand'}`} {...p} />
      {error && <p id={`${inputId}-err`} role="alert" className="text-sm text-terracotta">{error}</p>}
    </div>
  )
})
Input.displayName = 'Input'
