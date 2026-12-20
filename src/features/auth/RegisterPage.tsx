
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Checkbox } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { API_BASE_URL, authClient } from '../../lib/auth-client'

const schema = z.object({
  name: z.string().min(2, 'Enter your name'),
  restaurant: z.string().optional(),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
  confirm: z.string(),
  terms: z.boolean().refine(v => v, 'Please accept to continue'),
  invitationToken: z.string().optional(),
  restaurantId: z.string().optional(),
}).superRefine((v, ctx) => {
  const token = v.invitationToken?.trim()
  const restaurantId = v.restaurantId?.trim()

  if (token) {
    if (!/^[0-9a-f]{64}$/i.test(token)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['invitationToken'],
        message: 'Invalid invitation token',
      })
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(restaurantId || '')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['restaurantId'],
        message: 'Enter a valid restaurant ID',
      })
    }
  } else if (!v.restaurant?.trim() || v.restaurant.trim().length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['restaurant'],
      message: 'Enter your restaurant name',
    })
  }

  if (v.password !== v.confirm) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['confirm'],
      message: 'Passwords do not match',
    })
  }
})

type Values = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      restaurant: '',
      email: '',
      password: '',
      confirm: '',
      terms: false,
      invitationToken: '',
      restaurantId: '',
    },
  })

  const submit = async (values: Values) => {
    setServerError('')
    setNotice('')
    setLoading(true)

    try {
      const token = values.invitationToken?.trim()
      const restaurantId = values.restaurantId?.trim()

      const result = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        callbackURL: '/account',
      })

      if (result.error) {
        setServerError(
          result.error.message ||
          'Unable to create your account. Please try again.',
        )
        return
      }

      // Invited staff: save invitation details for acceptance
      // after email verification. Do not create a new restaurant.
      if (token && restaurantId) {
        sessionStorage.setItem('serveza.pendingInviteToken', token)
        sessionStorage.setItem('serveza.pendingInviteRestaurantId', restaurantId)

        navigate('/account')
        return
      }

      // Owner signup: create a new restaurant workspace.
      const workspace = await fetch(
        new URL('/api/tenant/bootstrap', API_BASE_URL),
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            restaurantName: values.restaurant?.trim(),
            branchName: 'Main Branch',
          }),
        },
      )

      if (!workspace.ok) {
        setNotice(
          'Your account was created, but restaurant setup could not finish yet. Please sign in later or contact support.',
        )
        return
      }

      navigate('/account')
    } catch {
      setServerError(
        'Could not reach Serveza. Your connection or authentication service may be unavailable.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="space-y-5"
      noValidate
    >
      <h1 className="text-3xl">Create account</h1>

      <p className="text-sm text-taupe">
        Create an owner account or join an existing restaurant using an invitation.
      </p>

      <Input
        label="Your name"
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="space-y-3 rounded-card border border-sand p-4">
        <h2 className="font-semibold">Owner registration</h2>

        <Input
          label="Restaurant name"
          autoComplete="organization"
          error={errors.restaurant?.message}
          {...register('restaurant')}
        />
      </div>

      <div className="space-y-3 rounded-card border border-sand p-4">
        <h2 className="font-semibold">Staff invitation (optional)</h2>

        <p className="text-sm text-taupe">
          If your restaurant has invited you, enter the invitation token
          and restaurant ID. Use the same email address that received
          the invitation.
        </p>

        <Input
          label="Invitation token"
          error={errors.invitationToken?.message}
          {...register('invitationToken')}
        />

        <Input
          label="Restaurant ID"
          error={errors.restaurantId?.message}
          {...register('restaurantId')}
        />
      </div>

      <Input
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />

      <PasswordInput
        label="Password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register('password')}
      />

      <PasswordInput
        label="Confirm password"
        autoComplete="new-password"
        error={errors.confirm?.message}
        {...register('confirm')}
      />

      <Checkbox
        label="I agree to the terms (placeholder)"
        error={errors.terms?.message}
        {...register('terms')}
      />

      {serverError && (
        <p role="alert" className="text-sm text-terracotta">
          {serverError}
        </p>
      )}

      {notice && (
        <p role="status" className="text-sm text-taupe">
          {notice}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        loading={loading}
      >
        Create account
      </Button>

      <p className="text-sm text-taupe">
        Already registered?{' '}
        <Link to="/login" className="text-terracotta">
          Log in
        </Link>
      </p>
    </form>
  )
}
