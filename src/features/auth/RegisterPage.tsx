import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Checkbox } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
const schema = z.object({
  name: z.string().min(2, 'Enter your name'), restaurant: z.string().min(2, 'Enter your restaurant name'),
  email: z.string().email('Enter a valid email'), password: z.string().min(8, 'At least 8 characters'), confirm: z.string(),
  terms: z.boolean().refine(v => v, 'Please accept to continue'),
}).refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type Values = z.infer<typeof schema>
export function RegisterPage() {
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  return (<form onSubmit={handleSubmit(() => setDone(true))} className="space-y-5" noValidate>
    <h1 className="text-3xl">Create account</h1><p className="text-sm text-taupe">Visual preview only. No account is created.</p>
    <Input label="Your name" autoComplete="name" error={errors.name?.message} {...register('name')} />
    <Input label="Restaurant name" error={errors.restaurant?.message} {...register('restaurant')} />
    <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
    <PasswordInput label="Password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
    <PasswordInput label="Confirm password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
    <Checkbox label="I agree to the terms (placeholder)" error={errors.terms?.message} {...register('terms')} />
    <Button type="submit" className="w-full">Create account</Button>
    {done && <p role="status" className="text-sm text-taupe">Form is valid. No account was created because registration is not connected yet.</p>}
    <p className="text-sm text-taupe">Already registered? <Link to="/login" className="text-terracotta">Log in</Link></p></form>)
}
