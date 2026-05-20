import { useState, useCallback } from 'react'
import api from '../lib/api'

export default function usePlaid() {
  const [linkToken, setLinkToken] = useState(null)
  const [loading, setLoading] = useState(false)
  const [exchanging, setExchanging] = useState(false)
  const [error, setError] = useState(null)

  const createLinkToken = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/api/plaid/link-token')
      setLinkToken(res.data.data.linkToken)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const exchangePublicToken = useCallback(async (publicToken) => {
    setExchanging(true)
    setError(null)
    try {
      await api.post('/api/plaid/exchange-token', { publicToken })
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setExchanging(false)
    }
  }, [])

  return { linkToken, loading, exchanging, error, createLinkToken, exchangePublicToken }
}
