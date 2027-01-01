
import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'

type Branch = {
  id: string
  name: string
  code: string
  address: string | null
  phone: string | null
  status: 'active' | 'inactive'
}

export function BranchesPage() {
  const restaurantId = localStorage.getItem('serveza.restaurantId') || ''
  const [branches, setBranches] = useState<Branch[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
const [editName, setEditName] = useState('')
const [editCode, setEditCode] = useState('')
const [editAddress, setEditAddress] = useState('')
const [editPhone, setEditPhone] = useState('')
  const loadBranches = async () => {
    if (!restaurantId) {
      setError('Restaurant workspace not found. Please sign in again.')
      return
    }

    try {
      const response = await fetch(
        new URL('/api/tenant/branches', API_BASE_URL),
        {
          credentials: 'include',
          headers: { 'X-Restaurant-Id': restaurantId },
        },
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not load branches')
      }

      setBranches(data.branches || [])
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load branches')
    }
  }

  useEffect(() => {
    void loadBranches()
  }, [])

  const createBranch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(
        new URL('/api/tenant/branches', API_BASE_URL),
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId,
          },
          body: JSON.stringify({ name, code, address, phone }),
        },
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not create branch')
      }

      setMessage('Branch created successfully.')
      setName('')
      setCode('')
      setAddress('')
      setPhone('')
      await loadBranches()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Branch creation failed')
    } finally {
      setLoading(false)
    }
  }

  const toggleStatus = async (branch: Branch) => {
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        new URL(`/api/tenant/branches/${branch.id}`, API_BASE_URL),
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId,
          },
          body: JSON.stringify({
            status: branch.status === 'active' ? 'inactive' : 'active',
          }),
        },
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not update branch')
      }

      setMessage('Branch status updated.')
      await loadBranches()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Branch update failed')
    }
  }
  const saveBranch = async () => {
    if (!editingBranch) return

    setError('')
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(
        new URL(`/api/tenant/branches/${editingBranch.id}`, API_BASE_URL),
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-Id': restaurantId,
          },
          body: JSON.stringify({
            name: editName,
            code: editCode,
            address: editAddress,
            phone: editPhone,
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not update branch')
      }

      setEditingBranch(null)
      setMessage('Branch details updated successfully.')
      await loadBranches()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Branch update failed')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Branch management</h1>
        <p className="mt-2 text-sm text-taupe">
          Create branches and manage their active status.
        </p>
      </div>

      <form onSubmit={createBranch} className="max-w-xl space-y-4 rounded-card border border-sand p-5">
        <h2 className="text-xl">Add a branch</h2>

        <label className="block text-sm">
          Branch name
          <input
            className="mt-1 w-full rounded-card border border-sand p-3"
            value={name}
            onChange={e => setName(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />
        </label>

        <label className="block text-sm">
          Branch code
          <input
            className="mt-1 w-full rounded-card border border-sand p-3 uppercase"
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            minLength={2}
            maxLength={20}
            pattern="[A-Z0-9_-]+"
            required
          />
        </label>

        <label className="block text-sm">
          Address
          <input
            className="mt-1 w-full rounded-card border border-sand p-3"
            value={address}
            onChange={e => setAddress(e.target.value)}
            maxLength={500}
          />
        </label>

        <label className="block text-sm">
          Phone
          <input
            className="mt-1 w-full rounded-card border border-sand p-3"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            maxLength={30}
          />
        </label>

        <button
          type="submit"
          disabled={loading || !restaurantId}
          className="rounded-card bg-charcoal px-5 py-3 text-white disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create branch'}
        </button>
      </form>

      {error && <p role="alert" className="text-sm text-terracotta">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}
      {editingBranch && (
        <form
          onSubmit={e => {
            e.preventDefault()
            void saveBranch()
          }}
          className="max-w-xl space-y-4 rounded-card border border-sand p-5"
        >
          <h2 className="text-xl">Edit branch</h2>

          <label className="block text-sm">
            Branch name
            <input
              className="mt-1 w-full rounded-card border border-sand p-3"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </label>

          <label className="block text-sm">
            Branch code
            <input
              className="mt-1 w-full rounded-card border border-sand p-3 uppercase"
              value={editCode}
              onChange={e => setEditCode(e.target.value.toUpperCase())}
              minLength={2}
              maxLength={20}
              pattern="[A-Z0-9_-]+"
              required
            />
          </label>

          <label className="block text-sm">
            Address
            <input
              className="mt-1 w-full rounded-card border border-sand p-3"
              value={editAddress}
              onChange={e => setEditAddress(e.target.value)}
              maxLength={500}
            />
          </label>

          <label className="block text-sm">
            Phone
            <input
              className="mt-1 w-full rounded-card border border-sand p-3"
              value={editPhone}
              onChange={e => setEditPhone(e.target.value)}
              maxLength={30}
            />
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-card bg-charcoal px-5 py-3 text-white disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save changes'}
            </button>

            <button
              type="button"
              onClick={() => setEditingBranch(null)}
              className="rounded-card border border-sand px-5 py-3"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <section className="space-y-3">
        <h2 className="text-xl">Your branches</h2>

        {branches.length === 0 ? (
          <p className="text-sm text-taupe">No branches found.</p>
        ) : (
          branches.map(branch => (
            <article key={branch.id} className="rounded-card border border-sand p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{branch.name}</h3>
                  <p className="text-sm text-taupe">Code: {branch.code}</p>
                  {branch.address && <p className="text-sm">{branch.address}</p>}
                  {branch.phone && <p className="text-sm">{branch.phone}</p>}
                  <p className="mt-1 text-sm">
                    Status: <strong>{branch.status}</strong>
                  </p>
                </div>
<button
  type="button"
  onClick={() => {
    setEditingBranch(branch)
    setEditName(branch.name)
    setEditCode(branch.code)
    setEditAddress(branch.address || '')
    setEditPhone(branch.phone || '')
    setError('')
    setMessage('')
  }}
  className="rounded-card border border-sand px-4 py-2 text-sm"
>
  Edit
</button>
                <button
                  type="button"
                  onClick={() => void toggleStatus(branch)}
                  className="rounded-card border border-sand px-4 py-2 text-sm"
                >
                  {branch.status === 'active' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}
