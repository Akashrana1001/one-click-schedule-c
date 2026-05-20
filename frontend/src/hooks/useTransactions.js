import { useState, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import api from '../lib/api'

export default function useTransactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/api/transactions')
      setTransactions(res.data.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const sync = useCallback(async () => {
    setSyncing(true)
    try {
      await api.post('/api/plaid/sync')
      await fetch()
    } finally {
      setSyncing(false)
    }
  }, [fetch])

  const override = useCallback(async (transactionId, userCategory) => {
    const res = await api.patch(`/api/transactions/${transactionId}`, { userCategory })
    setTransactions((prev) =>
      prev.map((t) => (t._id === transactionId ? { ...t, ...res.data.data } : t))
    )
    return res.data.data
  }, [])

  const exportCsv = useCallback(async () => {
    try {
      const res = await api.get('/api/transactions/export', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `schedule-c-transactions-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      if (err.response?.status === 402) {
        toast.error("Subscription required to export CSV. Redirecting to settings...", { duration: 4000 })
        setTimeout(() => {
          window.location.href = '/settings'
        }, 2000)
      } else {
        console.error(err)
        toast.error("Failed to export CSV.")
      }
    }
  }, [])

  return { transactions, loading, syncing, error, fetch, sync, override, exportCsv }
}
