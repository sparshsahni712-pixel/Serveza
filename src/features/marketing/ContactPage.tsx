import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Input } from '../../components/ui/Input'
import { Textarea } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Section } from '../../components/shared/Section'
const schema = z.object({ name: z.string().min(2, 'Enter your name'), email: z.string().email('Enter a valid email'), subject: z.string().min(3, 'Add a subject'), message: z.string().min(10, 'Please write at least 10 characters') })
type Values = z.infer<typeof schema>
export function ContactPage() {
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  return (<Section eyebrow="Contact" title="Say hello."><form onSubmit={handleSubmit(() => setDone(true))} noValidate className="max-w-xl space-y-5">
    <p role="note" className="rounded-card border border-sand bg-white p-3 text-sm text-taupe">Frontend-only form. Messages are not sent anywhere yet.</p>
    <Input label="Name" error={errors.name?.message} {...register('name')} /><Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
    <Input label="Subject" error={errors.subject?.message} {...register('subject')} /><Textarea label="Message" error={errors.message?.message} {...register('message')} />
    <Button type="submit">Validate message</Button>
    {done && <p role="status" className="text-sm text-taupe">Form is valid. Nothing was sent because no integration exists yet.</p>}</form></Section>)
}
