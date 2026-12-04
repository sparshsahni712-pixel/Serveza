import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
const schema = z.object({ email: z.string().email('Enter a valid email') })
type Values = z.infer<typeof schema>
export function ForgotPasswordPage() {
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  return (<form onSubmit={handleSubmit(() => setDone(true))} className="space-y-5" noValidate>
    <h1 className="text-3xl">Reset password</h1><p className="text-sm text-taupe">Visual preview only. No email will be sent.</p>
    <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
    <Button type="submit" className="w-full">Send reset link</Button>
    {done && <p role="status" className="text-sm text-taupe">Form is valid. Nothing was sent because password recovery is not connected yet.</p>}
    <Link to="/login" className="block text-sm text-terracotta">Back to log in</Link></form>)
}
