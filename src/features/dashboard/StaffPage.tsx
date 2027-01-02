
import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'

type Invitation = {
  id: string
  email: string
  status: string
  expires_at: string
  created_at: string
}

type StaffMember = {
  membership_id: string
  user_id: string
  name: string
  email: string
  status: string
  joined_at: string | null
  roles: string[]
  branches: {
    id: string
    name: string
    code: string
    status: string
  }[]
}

type Branch = {
  id: string
  name: string
  code: string
  status: string
}

export function StaffPage() {
  const [email, setEmail] = useState('')
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [inviteToken, setInviteToken] = useState('')
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [staffLoading, setStaffLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const restaurantId =
    localStorage.getItem('serveza.restaurantId') || ''

  const loadInvitations = async () => {
    if (!restaurantId) {
      setError('Restaurant workspace not found. Please sign in again.')
      return
    }

    try {
      const response = await fetch(
        new URL('/api/tenant/invitations', API_BASE_URL),
        {
          credentials: 'include',
          headers: { 'X-Restaurant-Id': restaurantId },
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not load invitations')
      }

      setInvitations(data.invitations || [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load invitations',
      )
    }
  }

  const loadStaff = async () => {
    if (!restaurantId) return

    setStaffLoading(true)

    try {
      const [membersResponse, branchesResponse] = await Promise.all([
        fetch(new URL('/api/tenant/members', API_BASE_URL), {
          credentials: 'include',
          headers: { 'X-Restaurant-Id': restaurantId },
        }),
        fetch(new URL('/api/tenant/branches', API_BASE_URL), {
          credentials: 'include',
          headers: { 'X-Restaurant-Id': restaurantId },
        }),
      ])

      const [membersData, branchesData] = await Promise.all([
        membersResponse.json(),
        branchesResponse.json(),
      ])

      if (!membersResponse.ok) {
        throw new Error(membersData.error || 'Could not load staff')
      }

      if (!branchesResponse.ok) {
        throw new Error(branchesData.error || 'Could not load branches')
      }

      setStaffMembers(membersData.members || [])
      setBranches(branchesData.branches || [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load staff',
      )
    } finally {
      setStaffLoading(false)
    }
  }

  const assignBranch = async (
    member: StaffMember,
    branchId: string,
    isAssigned: boolean,
  ) => {
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        new URL(
          `/api/tenant/members/${member.membership_id}/branches`,
          API_BASE_URL,
        ),
        {
          method: isAssigned ? 'DELETE' : 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId,
          },
          body: JSON.stringify({ branchId }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Branch assignment failed')
      }

      setMessage('Branch assignment updated.')
      await loadStaff()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Branch assignment failed',
      )
    }
  }

  useEffect(() => {
    void loadInvitations()
    void loadStaff()
  }, [])

  const createInvitation = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setInviteToken('')

    if (!restaurantId) {
      setError('Restaurant workspace not found. Please sign in again.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        new URL('/api/tenant/invitations', API_BASE_URL),
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId,
          },
          body: JSON.stringify({ email }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Invitation could not be created')
      }

      setInviteToken(data.inviteToken)
      setMessage(
        'Invitation created. Copy the token and share it securely with the staff member.',
      )
      setEmail('')
      await loadInvitations()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Invitation failed',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Staff management</h1>
        <p className="mt-2 text-sm text-taupe">
          Manage restaurant staff, invitations and branch assignments.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-terracotta">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="text-sm text-green-700">
          {message}
        </p>
      )}

      <section className="space-y-4 rounded-card border border-taupe/30 p-4">
        <h2 className="text-xl">Invite staff</h2>

        <form onSubmit={createInvitation} className="max-w-xl space-y-4">
          <Input
            label="Staff email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
          />

          <Button type="submit" loading={loading}>
            Create staff invitation
          </Button>
        </form>
      </section>

      {inviteToken && (
        <div className="max-w-xl rounded-card border border-taupe/30 p-4 space-y-3">
          <h2 className="font-semibold">Invitation token</h2>
          <p className="text-sm text-taupe">
            This token is shown only once. Share it only with the invited email address.
          </p>
          <code className="block break-all text-sm">
            {inviteToken}
          </code>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(inviteToken)
            }}
          >
            Copy token
          </Button>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl">Restaurant staff</h2>
          <Button
            type="button"
            variant="secondary"
            onClick={() => void loadStaff()}
            loading={staffLoading}
          >
            Refresh
          </Button>
        </div>

        {staffLoading ? (
          <p className="text-sm text-taupe">Loading staff members...</p>
        ) : staffMembers.length === 0 ? (
          <p className="text-sm text-taupe">
            No staff members found. Accepted invitations will appear here.
          </p>
        ) : (
          staffMembers.map(member => (
            <article
              key={member.membership_id}
              className="space-y-4 rounded-card border border-taupe/30 p-4"
            >
              <div>
                <h3 className="font-semibold">
                  {member.name || 'Unnamed staff member'}
                </h3>
                <p className="text-sm text-taupe">{member.email}</p>
                <p className="mt-1 text-xs text-taupe">
                  Status: {member.status}
                </p>
                <p className="text-xs text-taupe">
                  Roles: {Array.isArray(member.roles)
  ? member.roles.join(', ') || 'No roles assigned'
  : typeof member.roles === 'string'
    ? member.roles
    : 'No roles assigned'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold">
                  Assigned branches
                </h4>

                {member.branches?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {member.branches.map(branch => (
                      <span
                        key={branch.id}
                        className="rounded-full border border-taupe/30 px-3 py-1 text-xs"
                      >
                        {branch.name} ({branch.code})
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-taupe">
                    No branches assigned.
                  </p>
                )}
              </div>

              {member.status === 'active' && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">
                    Manage branch access
                  </h4>

                  {branches.filter(branch => branch.status === 'active').length === 0 ? (
                    <p className="text-xs text-taupe">
                      No active branches available.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {branches
                        .filter(branch => branch.status === 'active')
                        .map(branch => {
                          const isAssigned = member.branches?.some(
                            assigned => assigned.id === branch.id,
                          ) || false

                          return (
                            <Button
                              key={branch.id}
                              type="button"
                              variant="secondary"
                              onClick={() =>
                                void assignBranch(
                                  member,
                                  branch.id,
                                  isAssigned,
                                )
                              }
                            >
                              {isAssigned
                                ? `Remove ${branch.name}`
                                : `Assign ${branch.name}`}
                            </Button>
                          )
                        })}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl">Invitations</h2>

        {invitations.length === 0 ? (
          <p className="text-sm text-taupe">
            No invitations found.
          </p>
        ) : (
          invitations.map(invitation => (
            <div
              key={invitation.id}
              className="rounded-card border border-taupe/30 p-4"
            >
              <p className="font-medium">{invitation.email}</p>
              <p className="mt-1 text-sm text-taupe">
                Status: {invitation.status}
              </p>
              <p className="text-xs text-taupe">
                Expires: {new Date(invitation.expires_at).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </section>
    </div>
  )
}
