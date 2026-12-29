
import { useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'

const MAIN_BRANCH_ID =
  '1585b3e2-b566-4535-9fc2-3fac33a5187a'

export function BranchAuthorizationTestPage() {
  const [branchId, setBranchId] = useState(MAIN_BRANCH_ID)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<number | null>(null)
  const [responseBody, setResponseBody] = useState('')

  const runTest = async () => {
    const restaurantId =
      localStorage.getItem('serveza.restaurantId')

    if (!restaurantId) {
      setResponseBody('Restaurant workspace ID is missing.')
      return
    }

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

    if (!uuidPattern.test(branchId.trim())) {
      setResponseBody('Enter a valid branch UUID.')
      return
    }

    setLoading(true)
    setStatus(null)
    setResponseBody('')

    try {
      const response = await fetch(
        new URL(
          `/api/tenant/orders?branchId=${encodeURIComponent(branchId.trim())}`,
          API_BASE_URL
        ),
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'X-Restaurant-Id': restaurantId,
          },
        }
      )

      const body = await response.text()
      setStatus(response.status)

      try {
        setResponseBody(
          JSON.stringify(JSON.parse(body), null, 2)
        )
      } catch {
        setResponseBody(body || '(empty response)')
      }
    } catch {
      setResponseBody('Network request failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="max-w-2xl space-y-5">
      <h1 className="text-3xl font-semibold">
        Temporary branch authorization test
      </h1>

      <label className="block text-sm">
        Branch ID

        <input
          value={branchId}
          onChange={event => setBranchId(event.target.value)}
          className="mt-2 w-full rounded-card border border-sand bg-white px-3 py-3 font-mono text-xs"
        />
      </label>

      <button
        type="button"
        onClick={() => void runTest()}
        disabled={loading}
        className="rounded-card bg-charcoal px-5 py-3 text-sm text-ivory disabled:opacity-50"
      >
        {loading ? 'Testing…' : 'Run read-only test'}
      </button>

      {status !== null && (
        <p className="text-sm font-semibold">
          HTTP status: {status}
        </p>
      )}

      {responseBody && (
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-card border border-sand bg-white p-4 text-xs">
          {responseBody}
        </pre>
      )}

      <p className="text-xs text-taupe">
        Read-only test. No database changes are made.
      </p>
    </section>
  )
}
