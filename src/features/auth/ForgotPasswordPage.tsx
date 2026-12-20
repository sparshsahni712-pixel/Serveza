import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { authClient } from '../../lib/auth-client'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
})

type Values = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const [done, setDone] = useState(false)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async ({ email }: Values) => {
    setServerError('')

    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    })

    if (error) {
      setServerError('Unable to process the request. Please try again.')
      return
    }

    setDone(true)
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5"
      noValidate
    >
      <h1 className="text-3xl">Reset password</h1>

      <p className="text-sm text-taupe">
        Enter your registered email address. If eligible,
        you will receive a password reset link.
      </p>

      <Input
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />

      <Button
        type="submit"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Sending...' : 'Send reset link'}
      </Button>

      {done && (
        <p role="status" className="text-sm text-taupe">
          If the account exists, a reset link will be sent.
          Check your inbox.
        </p>
      )}

      {serverError && (
        <p role="alert" className="text-sm text-red-600">
          {serverError}
        </p>
      )}

      <Link to="/login" className="block text-sm text-terracotta">
        Back to log in
      </Link>
    </form>
  )
}