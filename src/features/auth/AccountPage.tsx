import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authClient } from '../../lib/auth-client'
import { Button } from '../../components/ui/Button'

export function AccountPage() {
  const navigate = useNavigate()
  const { data: session, isPending, error } = authClient.useSession()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const logout = async () => {
    setBusy(true)
    setMessage('')
    try {
      const result = await authClient.signOut()
      if (result.error) {
        setMessage(result.error.message || 'Could not sign out.')
        return
      }
      navigate('/login')
    } catch {
      setMessage('Could not reach the authentication service.')
    } finally {
      setBusy(false)
    }
  }

  if (isPending) return <p className="text-sm text-taupe">Loading your account…</p>
  if (error || !session?.user) return (
    <div className="space-y-4">
      <h1 className="text-3xl">Sign in required</h1>
      <p className="text-sm text-taupe">Your session is not available. Please sign in to continue.</p>
      <Link to="/login" className="text-sm text-terracotta">Go to login</Link>
    </div>
  )

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Your Serveza account</h1>
      <p className="text-sm text-taupe">You are signed in as <strong>{session.user.name}</strong>.</p>
      <p className="text-sm text-taupe">{session.user.email}</p>
      <p className="rounded-card border border-sand bg-ivory p-4 text-sm text-taupe">
        Authentication is connected. Restaurant operations screens are still demo-only until the tenant APIs and authorization checks are completed.
      </p>
      {message && <p role="alert" className="text-sm text-terracotta">{message}</p>}
      <Button onClick={logout} loading={busy}>Sign out</Button>
    </div>
  )
}
