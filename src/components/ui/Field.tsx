import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
const ctl = (e?: string) => `w-full rounded-card border bg-white px-4 py-3 text-sm text-charcoal ${e ? 'border-terracotta' : 'border-sand'}`
function Wrap({ label, id, error, children }: { label: string; id: string; error?: string; children: ReactNode }) {
  return (<div className="space-y-1"><label htmlFor={id} className="text-sm font-medium">{label}</label>{children}
    {error && <p id={`${id}-err`} role="alert" className="text-sm text-terracotta">{error}</p>}</div>)
}
const aria = (id: string, error?: string) => ({ 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : undefined })
type Base = { label: string; error?: string }
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Base>(({ label, error, ...p }, ref) => {
  const id = p.id ?? p.name ?? label
  return <Wrap label={label} id={id} error={error}><textarea ref={ref} id={id} rows={5} className={ctl(error)} {...aria(id, error)} {...p} /></Wrap>
})
Textarea.displayName = 'Textarea'
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Base & { options: { value: string; label: string }[] }>(({ label, error, options, ...p }, ref) => {
  const id = p.id ?? p.name ?? label
  return <Wrap label={label} id={id} error={error}><select ref={ref} id={id} className={ctl(error)} {...aria(id, error)} {...p}>
    {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Wrap>
})
Select.displayName = 'Select'
export const Checkbox = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Base>(({ label, error, ...p }, ref) => {
  const id = p.id ?? p.name ?? label
  return (<div><label htmlFor={id} className="flex items-start gap-3 text-sm"><input ref={ref} id={id} type="checkbox" className="mt-0.5 h-4 w-4 accent-terracotta" {...aria(id, error)} {...p} />{label}</label>
    {error && <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-terracotta">{error}</p>}</div>)
})
Checkbox.displayName = 'Checkbox'
