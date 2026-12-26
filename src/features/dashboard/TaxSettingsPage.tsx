
import { useCallback, useEffect, useState } from 'react'
import { API_BASE_URL } from '../../lib/auth-client'

type TaxSettings = {
  tax_enabled: boolean
  tax_rate: string | number
  tax_inclusive: boolean
  updated_at: string | null
}

export function TaxSettingsPage() {
  const [settings, setSettings] = useState<TaxSettings>({
    tax_enabled: false,
    tax_rate: '0.00',
    tax_inclusive: false,
    updated_at: null,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const restaurantId = localStorage.getItem('serveza.restaurantId')

  const request = useCallback(async (method: 'GET' | 'PATCH', body?: object) => {
    if (!restaurantId) {
      throw new Error('Restaurant not selected. Please sign in again.')
    }

    const response = await fetch(
      `${API_BASE_URL}/api/tenant/tax-settings`,
      {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Restaurant-Id': restaurantId,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      },
    )

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.error || 'Request failed')
    }

    return data
  }, [restaurantId])

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await request('GET')
      setSettings(data.settings)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load tax settings')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  const saveSettings = async () => {
    const rate = Number(settings.tax_rate)

    if (!Number.isFinite(rate) || rate < 0 || rate > 100 ||
        Math.round(rate * 100) !== rate * 100) {
      setError('Enter a tax rate from 0 to 100, with at most 2 decimal places.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    try {
      const data = await request('PATCH', {
        taxEnabled: settings.tax_enabled,
        taxRate: rate,
        taxInclusive: settings.tax_inclusive,
      })

      setSettings(data.settings)
      setNotice('Tax settings saved successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <header>
        <p className="text-sm font-medium text-orange-700">RESTAURANT SETTINGS</p>
        <h1 className="text-3xl font-semibold text-stone-900">Tax Settings</h1>
        <p className="mt-1 text-sm text-stone-500">
          Configure how tax is applied to customer orders.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border bg-white p-8 text-center text-stone-500">
          Loading tax settings...
        </div>
      ) : (
        <section className="max-w-2xl space-y-5 rounded-xl border border-stone-200 bg-white p-5">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">GST configuration</h2>
            <p className="mt-1 text-sm text-stone-500">
              Tax is disabled by default. Enable it only after confirming the applicable rate and treatment for your restaurant.
            </p>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-lg border border-stone-200 p-4">
            <span>
              <span className="block font-medium text-stone-900">Enable tax</span>
              <span className="text-sm text-stone-500">Apply configured tax to new orders.</span>
            </span>
            <input
              type="checkbox"
              checked={settings.tax_enabled}
              onChange={(e) => setSettings({
                ...settings,
                tax_enabled: e.target.checked,
              })}
              className="h-5 w-5"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Tax rate (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={settings.tax_rate}
              onChange={(e) => setSettings({
                ...settings,
                tax_rate: e.target.value,
              })}
              disabled={!settings.tax_enabled}
              className="w-full rounded-lg border border-stone-300 px-3 py-3 disabled:bg-stone-100"
              placeholder="Enter your configured rate"
            />
          </label>

          <div className="space-y-3">
            <p className="text-sm font-medium text-stone-800">Menu price treatment</p>

            <label className="flex items-start gap-3 rounded-lg border border-stone-200 p-4">
              <input
                type="radio"
                name="taxInclusive"
                checked={!settings.tax_inclusive}
                onChange={() => setSettings({
                  ...settings,
                  tax_inclusive: false,
                })}
                disabled={!settings.tax_enabled}
                className="mt-1"
              />
              <span>
                <span className="block font-medium">Tax exclusive</span>
                <span className="text-sm text-stone-500">
                  Tax is added to the menu price.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-stone-200 p-4">
              <input
                type="radio"
                name="taxInclusive"
                checked={settings.tax_inclusive}
                onChange={() => setSettings({
                  ...settings,
                  tax_inclusive: true,
                })}
                disabled={!settings.tax_enabled}
                className="mt-1"
              />
              <span>
                <span className="block font-medium">Tax inclusive</span>
                <span className="text-sm text-stone-500">
                  Menu price already includes tax.
                </span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => void saveSettings()}
              disabled={saving}
              className="rounded-lg bg-stone-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save tax settings'}
            </button>

            <button
              onClick={() => void loadSettings()}
              disabled={saving}
              className="rounded-lg border border-stone-300 px-5 py-3 text-sm"
            >
              Reload
            </button>
          </div>
        </section>
      )}
    </main>
  )
}
