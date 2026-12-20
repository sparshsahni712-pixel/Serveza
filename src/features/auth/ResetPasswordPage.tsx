import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useSearchParams } from 'react-router-dom'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Button } from '../../components/ui/Button'
import { authClient } from '../../lib/auth-client'

const schema = z.object({
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type Values = z.infer<typeof schema>

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const invalidLink = !token || searchParams.has('error')

  const [done, setDone] = useState(false)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async ({ password }: Values) => {
    if (!token) return

    setServerError('')

    try {
      const { error } = await authClient.resetPassword({
        newPassword: password,
        token,
      })

      if (error) {
        setServerError('This reset link is invalid or expired. Request a new one.')
        return
      }

      setDone(true)
    } catch {
      setServerError('Unable to reset password. Please try again.')
    }
  }

  if (invalidLink) {
    return (
      <div className="space-y-5">
        <h1 className="text-3xl">Invalid reset link</h1>
        <p className="text-sm text-taupe">
          This link is missing, invalid, or expired.
          Please request a new password reset link.
        </p>
        <Link to="/forgot-password" className="block text-sm text-terracotta">
          Request a new link
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="space-y-5">
        <h1 className="text-3xl">Password updated</h1>
        <p className="text-sm text-taupe">
          Your password has been reset successfully.
        </p>
        <Link to="/login" className="block text-sm text-terracotta">
          Continue to login
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <h1 className="text-3xl">Set new password</h1>

      <p className="text-sm text-taupe">
        Choose a new password for your Serveza account.
      </p>

      <PasswordInput
        label="New password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register('password')}
      />

      <PasswordInput
        label="Confirm new password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Updating...' : 'Update password'}
      </Button>

      {serverError && (
        <p role="alert" className="text-sm text-red-600">
          {serverError}
        </p>
      )}
    </form>
  )
}
