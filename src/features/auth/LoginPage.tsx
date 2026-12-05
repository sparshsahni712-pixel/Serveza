import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Button } from '../../components/ui/Button'
import { authClient } from '../../lib/auth-client'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
})
type Values = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })

  const submit = async (values: Values) => {
    setServerError('')
    setLoading(true)
    try {
      const result = await authClient.signIn.email({
        email: values.email,
        password: values.password,
        callbackURL: '/account',
      })
      if (result.error) {
        setServerError(result.error.message || 'Unable to sign in. Check your details and try again.')
        return
      }
      navigate('/account')
    } catch {
      setServerError('Could not reach Serveza authentication. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
      <h1 className="text-3xl">Log in</h1>
      <p className="text-sm text-taupe">Sign in to your Serveza account.</p>
      <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <PasswordInput label="Password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
      {serverError && <p role="alert" className="text-sm text-terracotta">{serverError}</p>}
      <Button type="submit" className="w-full" loading={loading}>Log in</Button>
      <Link to="/forgot-password" className="block text-sm text-terracotta">Forgot password?</Link>
      <p className="text-sm text-taupe">New to Serveza? <Link to="/register" className="text-terracotta">Create an account</Link></p>
    </form>
  )
}
