import { forwardRef, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from './Input'
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string; error?: string }>((p, ref) => {
  const [show, setShow] = useState(false)
  return (<div className="relative"><Input ref={ref} type={show ? 'text' : 'password'} {...p} />
    <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-9">
      {show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>)
})
PasswordInput.displayName = 'PasswordInput'
