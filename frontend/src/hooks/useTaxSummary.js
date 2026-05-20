import { useState, useCallback } from 'react'
import api from '../lib/api'

export default function useTaxSummary() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/api/tax/summary')
      setSummary(res.data.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const updateSettings = useCallback(async ({ estimatedAnnualIncome, filingStatus }) => {
    const res = await api.patch('/api/users/me', { estimatedAnnualIncome, filingStatus })
    return res.data.data
  }, [])

  return { summary, loading, error, fetch, updateSettings }
}
