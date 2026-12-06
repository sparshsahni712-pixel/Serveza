import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Checkbox } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { authClient } from '../../lib/auth-client'

const schema = z.object({
  name: z.string().min(2, 'Enter your name'),
  restaurant: z.string().min(2, 'Enter your restaurant name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
  confirm: z.string(),
  terms: z.boolean().refine(v => v, 'Please accept to continue'),
}).refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type Values = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })

  const submit = async (values: Values) => {
    setServerError('')
    setNotice('')
    setLoading(true)
    try {
      const result = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        callbackURL: '/account',
      })
      if (result.error) {
        setServerError(result.error.message || 'Unable to create your account. Please try again.')
        return
      }

      const apiBase = import.meta.env.VITE_API_BASE_URL || window.location.origin
      const workspace = await fetch(new URL('/api/tenant/bootstrap', apiBase), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurantName: values.restaurant, branchName: 'Main Branch' }),
      })
      if (!workspace.ok) {
        setNotice('Your account was created, but restaurant setup could not finish yet. Please sign in later or contact support.')
        return
      }
      navigate('/account')
    } catch {
      setServerError('Could not reach Serveza. Your connection or authentication service may be unavailable.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
      <h1 className="text-3xl">Create account</h1>
      <p className="text-sm text-taupe">Create your Serveza owner account and restaurant workspace.</p>
      <Input label="Your name" autoComplete="name" error={errors.name?.message} {...register('name')} />
      <Input label="Restaurant name" autoComplete="organization" error={errors.restaurant?.message} {...register('restaurant')} />
      <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <PasswordInput label="Password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
      <PasswordInput label="Confirm password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
      <Checkbox label="I agree to the terms (placeholder)" error={errors.terms?.message} {...register('terms')} />
      {serverError && <p role="alert" className="text-sm text-terracotta">{serverError}</p>}
      {notice && <p role="status" className="text-sm text-taupe">{notice}</p>}
      <Button type="submit" className="w-full" loading={loading}>Create account</Button>
      <p className="text-sm text-taupe">Already registered? <Link to="/login" className="text-terracotta">Log in</Link></p>
    </form>
  )
}
