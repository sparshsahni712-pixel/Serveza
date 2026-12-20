
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authClient, API_BASE_URL } from '../../lib/auth-client'
import { Button } from '../../components/ui/Button'

type Restaurant = {
  id: string
  name: string
}

export function AccountPage() {
  const navigate = useNavigate()
  const { data: session, isPending, error } = authClient.useSession()

  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [verificationBusy, setVerificationBusy] = useState(false)
  const [verificationMessage, setVerificationMessage] = useState('')

  const [restaurantId, setRestaurantId] = useState(() => {
    try {
      return localStorage.getItem('serveza.restaurantId') ?? ''
    } catch {
      return ''
    }
  })

  const [pendingInviteToken, setPendingInviteToken] = useState(() => {
    try {
      return sessionStorage.getItem('serveza.pendingInviteToken') ?? ''
    } catch {
      return ''
    }
  })

  const [pendingInviteRestaurantId, setPendingInviteRestaurantId] = useState(() => {
    try {
      return sessionStorage.getItem('serveza.pendingInviteRestaurantId') ?? ''
    } catch {
      return ''
    }
  })

  const [inviteBusy, setInviteBusy] = useState(false)
  const [inviteMessage, setInviteMessage] = useState('')

  const [roleManageBusy, setRoleManageBusy] = useState(false)
  const [roleManageMessage, setRoleManageMessage] = useState('')
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)

  const [branchTestBusy, setBranchTestBusy] = useState(false)
  const [branchTestMessage, setBranchTestMessage] = useState('')

  const [memberTestBusy, setMemberTestBusy] = useState(false)
  const [memberTestMessage, setMemberTestMessage] = useState('')

  const [invitationTestBusy, setInvitationTestBusy] = useState(false)
  const [invitationTestMessage, setInvitationTestMessage] = useState('')

  const [roleTestBusy, setRoleTestBusy] = useState(false)
  const [roleTestMessage, setRoleTestMessage] = useState('')

  const testBranchAccess = async () => {
    setBranchTestBusy(true)
    setBranchTestMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/branches', API_BASE_URL),
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'X-Restaurant-Id': restaurantId.trim(),
          },
        }
      )

      const payload = await response.json() as {
        branches?: unknown[]
        error?: string
      }

      if (!response.ok) {
        setBranchTestMessage(payload.error || 'Branch access denied.')
        return
      }

      setBranchTestMessage(
        `Success! Branch access verified. Found ${payload.branches?.length ?? 0} branches.`
      )
    } catch {
      setBranchTestMessage('Could not reach Serveza API.')
    } finally {
      setBranchTestBusy(false)
    }
  }

  const testBranchManage = async () => {
    setBranchTestBusy(true)
    setBranchTestMessage('')

    try {
      const code = `RBAC${Date.now().toString(36).toUpperCase()}`

      const response = await fetch(
        new URL('/api/tenant/branches', API_BASE_URL),
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId.trim(),
          },
          body: JSON.stringify({
            name: 'Serveza RBAC Test',
            code,
          }),
        }
      )

      const payload = await response.json() as {
        branch?: { id: string; name: string; code: string }
        error?: string
      }

      if (!response.ok || !payload.branch) {
        setBranchTestMessage(
          payload.error || 'Branch management test failed.'
        )
        return
      }

      setBranchTestMessage(
        `Success! branch.manage verified. Created test branch "${payload.branch.name}" (${payload.branch.code}).`
      )
    } catch {
      setBranchTestMessage('Could not reach Serveza API.')
    } finally {
      setBranchTestBusy(false)
    }
  }

  const testRestaurantManage = async () => {
    setBusy(true)
    setMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/me', API_BASE_URL),
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId.trim(),
          },
          body: JSON.stringify({
            name: restaurant?.name ?? '',
          }),
        }
      )

      const payload = await response.json() as {
        restaurant?: Restaurant
        error?: string
      }

      if (!response.ok || !payload.restaurant) {
        setMessage(payload.error || 'Restaurant manage test failed.')
        return
      }

      setRestaurant(payload.restaurant)
      setMessage('Success! restaurant.manage permission verified.')
    } catch {
      setMessage('Could not reach Serveza API.')
    } finally {
      setBusy(false)
    }
  }

  const testMemberView = async () => {
    setMemberTestBusy(true)
    setMemberTestMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/members', API_BASE_URL),
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'X-Restaurant-Id': restaurantId.trim(),
          },
        }
      )

      const payload = await response.json() as {
        members?: Array<{
          name: string
          roles: string[]
        }>
        count?: number
        error?: string
      }

      if (!response.ok) {
        setMemberTestMessage(payload.error || 'Member access denied.')
        return
      }

      setMemberTestMessage(
        `Success! member.view verified. Found ${payload.count ?? 0} members.`
      )
    } catch {
      setMemberTestMessage('Could not reach Serveza API.')
    } finally {
      setMemberTestBusy(false)
    }
  }

  const testInvitationManage = async () => {
    setInvitationTestBusy(true)
    setInvitationTestMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/invitations', API_BASE_URL),
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'X-Restaurant-Id': restaurantId.trim(),
          },
        }
      )

      const payload = await response.json() as {
        invitations?: unknown[]
        count?: number
        error?: string
      }

      if (!response.ok) {
        setInvitationTestMessage(
          payload.error || 'Invitation access denied.'
        )
        return
      }

      setInvitationTestMessage(
        `Success! invitation.manage verified. Found ${payload.count ?? 0} invitations.`
      )
    } catch {
      setInvitationTestMessage('Could not reach Serveza API.')
    } finally {
      setInvitationTestBusy(false)
    }
  }

  const testRoleView = async () => {
    setRoleTestBusy(true)
    setRoleTestMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/roles', API_BASE_URL),
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'X-Restaurant-Id': restaurantId.trim(),
          },
        }
      )

      const payload = await response.json() as {
        roles?: Array<{
          id: string
          name: string
          permissions: string[]
        }>
        count?: number
        error?: string
      }

      if (!response.ok) {
        setRoleTestMessage(payload.error || 'Role access denied.')
        return
      }

      setRoleTestMessage(
        `Success! role.view verified. Found ${payload.count ?? 0} roles.`
      )
    } catch {
      setRoleTestMessage('Could not reach Serveza API.')
    } finally {
      setRoleTestBusy(false)
    }
  }

  const testRoleManage = async () => {
    setRoleManageBusy(true)
    setRoleManageMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/roles', API_BASE_URL),
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId.trim(),
          },
          body: JSON.stringify({
            name: `RBAC Test ${Date.now()}`,
            description: 'Temporary custom role permission test',
            permissions: ['restaurant.view', 'branch.view'],
          }),
        }
      )

      const payload = await response.json() as {
        role?: { id: string; name: string }
        error?: string
      }

      if (!response.ok || !payload.role) {
        setRoleManageMessage(
          payload.error || 'Role management test failed.'
        )
        return
      }

      setRoleManageMessage(
        `Success! role.manage verified. Created "${payload.role.name}".`
      )
    } catch {
      setRoleManageMessage('Could not reach Serveza API.')
    } finally {
      setRoleManageBusy(false)
    }
  }

  const verifyRestaurant = async () => {
    setBusy(true)
    setMessage('')
    setRestaurant(null)

    try {
      const response = await fetch(
        new URL('/api/tenant/me', API_BASE_URL),
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'X-Restaurant-Id': restaurantId.trim(),
          },
        }
      )

      const payload = await response.json() as {
        restaurant?: Restaurant
        error?: string
      }

      if (!response.ok || !payload.restaurant) {
        setMessage(
          payload.error || 'Could not verify restaurant access.'
        )
        return
      }

      setRestaurant(payload.restaurant)

      try {
        localStorage.setItem(
          'serveza.restaurantId',
          payload.restaurant.id
        )
      } catch {
        // Storage is optional.
      }
    } catch {
      setMessage('Could not reach Serveza API.')
    } finally {
      setBusy(false)
    }
  }

  const acceptStaffInvitation = async () => {
    if (!session?.user.emailVerified) {
      setInviteMessage(
        'Please verify your email before accepting the invitation.'
      )
      return
    }

    if (!pendingInviteToken || !pendingInviteRestaurantId) {
      setInviteMessage('Invitation details are missing. Please register again using your invitation.')
      return
    }

    setInviteBusy(true)
    setInviteMessage('')

    try {
      const response = await fetch(
        new URL('/api/tenant/invitations/accept', API_BASE_URL),
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': pendingInviteRestaurantId,
          },
          body: JSON.stringify({
            token: pendingInviteToken,
          }),
        }
      )

      const payload = await response.json() as {
        success?: boolean
        error?: string
      }

      if (!response.ok || !payload.success) {
        setInviteMessage(
          payload.error || 'Could not accept the invitation.'
        )
        return
      }

      try {
        localStorage.setItem(
          'serveza.restaurantId',
          pendingInviteRestaurantId
        )
        sessionStorage.removeItem('serveza.pendingInviteToken')
        sessionStorage.removeItem('serveza.pendingInviteRestaurantId')
      } catch {
        // Storage is optional.
      }

      setRestaurantId(pendingInviteRestaurantId)
      setPendingInviteToken('')
      setPendingInviteRestaurantId('')
      setInviteMessage(
        'Invitation accepted! You have joined the restaurant as Staff.'
      )
    } catch {
      setInviteMessage('Could not reach Serveza API.')
    } finally {
      setInviteBusy(false)
    }
  }

  const resendVerificationEmail = async () => {
    setVerificationBusy(true)
    setVerificationMessage('')

    try {
      const result = await authClient.sendVerificationEmail({
        email: session!.user.email,
        callbackURL: `${window.location.origin}/account`,
      })

      if (result.error) {
        setVerificationMessage(
          result.error.message || 'Could not send verification email.'
        )
        return
      }

      setVerificationMessage(
        'Verification email sent. Check your inbox and spam folder.'
      )
    } catch {
      setVerificationMessage('Could not reach the authentication service.')
    } finally {
      setVerificationBusy(false)
    }
  }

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
      setMessage('Could not reach authentication service.')
    } finally {
      setBusy(false)
    }
  }

  if (isPending) {
    return <p className="text-sm text-taupe">Loading your account…</p>
  }

  if (error || !session?.user) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl">Sign in required</h1>
        <p className="text-sm text-taupe">
          Your session is not available. Please sign in.
        </p>
        <Link to="/login" className="text-sm text-terracotta">
          Go to login
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Your Serveza account</h1>

      <p className="text-sm text-taupe">
        You are signed in as <strong>{session.user.name}</strong>.
      </p>

      <p className="text-sm text-taupe">
        {session.user.email}
      </p>

      {pendingInviteToken && pendingInviteRestaurantId && (
        <section className="space-y-3 rounded-card border border-sand bg-ivory p-4">
          <h2 className="text-lg">Join restaurant as Staff</h2>

          <p className="text-sm text-taupe">
            You have a pending staff invitation. Verify your email first,
            then accept the invitation.
          </p>

          {!session.user.emailVerified && (
            <p className="text-sm text-terracotta">
              Email verification is required before accepting.
            </p>
          )}

          <Button
            onClick={acceptStaffInvitation}
            loading={inviteBusy}
            disabled={inviteBusy || !session.user.emailVerified}
          >
            Accept staff invitation
          </Button>

          {inviteMessage && (
            <p role="status" className="text-sm text-taupe">
              {inviteMessage}
            </p>
          )}
        </section>
      )}

      {!session.user.emailVerified && (
        <div className="space-y-2">
          <Button
            onClick={resendVerificationEmail}
            loading={verificationBusy}
            disabled={verificationBusy}
          >
            Resend verification email
          </Button>

          {verificationMessage && (
            <p role="status" className="text-sm text-taupe">
              {verificationMessage}
            </p>
          )}
        </div>
      )}

      <section className="space-y-3 rounded-card border border-sand bg-ivory p-4">
        <h2 className="text-lg">Restaurant workspace</h2>

        <p className="text-sm text-taupe">
          Enter your restaurant ID to verify your membership.
        </p>

        <label
          htmlFor="restaurant-id"
          className="block text-sm font-medium text-charcoal"
        >
          Restaurant ID
        </label>

        <input
          id="restaurant-id"
          value={restaurantId}
          onChange={event => setRestaurantId(event.target.value)}
          placeholder="Paste restaurant UUID"
          className="w-full rounded-card border border-sand bg-white px-3 py-2 text-sm"
        />

        <Button
          onClick={verifyRestaurant}
          loading={busy}
          disabled={!restaurantId.trim() || busy}
        >
          Verify restaurant
        </Button>

        {restaurant && (
          <div className="rounded-card border border-sand bg-white p-3">
            <p className="font-semibold">
              Verified: {restaurant.name}
            </p>

            <p className="break-all text-sm text-taupe">
              {restaurant.id}
            </p>

            <p className="mt-2 text-sm text-taupe">
              Membership verified. Live restaurant operations
              APIs are not connected yet.
            </p>

            <Button
              onClick={testRoleView}
              loading={roleTestBusy}
              disabled={roleTestBusy || !restaurantId.trim() || !restaurant}
            >
              Test role view
            </Button>

            <Button
              onClick={testRoleManage}
              loading={roleManageBusy}
              disabled={roleManageBusy || !restaurant}
            >
              Test role management
            </Button>

            {roleManageMessage && (
              <p role="status" className="text-sm text-taupe">
                {roleManageMessage}
              </p>
            )}

            {roleTestMessage && (
              <p role="status" className="text-sm text-taupe">
                {roleTestMessage}
              </p>
            )}

            <Button
              onClick={testBranchAccess}
              loading={branchTestBusy}
              disabled={branchTestBusy || !restaurantId.trim()}
            >
              Test branch access
            </Button>

            <Button
              onClick={testBranchManage}
              loading={branchTestBusy}
              disabled={branchTestBusy || !restaurantId.trim()}
            >
              Test branch management
            </Button>

            <Button
              onClick={testRestaurantManage}
              loading={busy}
              disabled={busy || !restaurantId.trim() || !restaurant}
            >
              Test restaurant management
            </Button>

            {branchTestMessage && (
              <p role="status" className="text-sm text-taupe">
                {branchTestMessage}
              </p>
            )}

            <Button
              onClick={testMemberView}
              loading={memberTestBusy}
              disabled={memberTestBusy || !restaurantId.trim() || !restaurant}
            >
              Test member view
            </Button>

            {memberTestMessage && (
              <p role="status" className="text-sm text-taupe">
                {memberTestMessage}
              </p>
            )}

            <Button
              onClick={testInvitationManage}
              loading={invitationTestBusy}
              disabled={invitationTestBusy || !restaurantId.trim() || !restaurant}
            >
              Test invitation manage
            </Button>

            {invitationTestMessage && (
              <p role="status" className="text-sm text-taupe">
                {invitationTestMessage}
              </p>
            )}

            <Link
              to="/demo/admin"
              className="mt-3 inline-block text-terracotta"
            >
              Open admin preview
            </Link>
          </div>
        )}
      </section>

      {message && (
        <p role="alert" className="text-sm text-terracotta">
          {message}
        </p>
      )}

      <Button onClick={logout} loading={busy}>
        Sign out
      </Button>
    </div>
  )
}
