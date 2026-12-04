import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
const schema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(8, 'At least 8 characters') })
type Values = z.infer<typeof schema>
export function LoginPage() {
  const [show, setShow] = useState(false)
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  return (
    <form onSubmit={handleSubmit(() => setDone(true))} className="space-y-5" noValidate>
      <h1 className="text-3xl">Log in</h1>
      <p className="text-sm text-taupe">Visual preview only. Authentication arrives in a later phase.</p>
      <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <div className="relative">
        <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-9">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <Button type="submit" className="w-full">Log in</Button>
      {done && <p role="status" className="text-sm text-taupe">Form is valid. No account system is connected yet.</p>}
      <Link to="/forgot-password" className="block text-sm text-terracotta">Forgot password?</Link>
      <p className="text-sm text-taupe">New to Serveza? <Link to="/register" className="text-terracotta">Create an account</Link></p>
    </form>
  )
}
