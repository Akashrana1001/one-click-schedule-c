import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { createLinkToken, exchangePublicToken, syncTransactions } from '../services/plaidService.js'
import User from '../models/User.js'
import { sendSyncFailureEmail } from '../services/emailService.js'

const router = Router()

// All Plaid routes require authentication
router.use(requireAuth)

/**
 * POST /api/plaid/link-token
 * Creates a Plaid Link token for the frontend to open the bank connection modal.
 */
router.post('/link-token', async (req, res, next) => {
  try {
    const linkToken = await createLinkToken(req.auth.userId)
    res.json({ success: true, data: { linkToken } })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/plaid/exchange-token
 * Exchanges a Plaid public_token for a permanent access_token.
 * Encrypts and stores the token, then auto-syncs transactions.
 */
router.post('/exchange-token', async (req, res, next) => {
  try {
    const { publicToken } = req.body
    if (!publicToken) {
      return res.status(400).json({ success: false, error: 'publicToken is required' })
    }

    const result = await exchangePublicToken(publicToken, req.auth.userId)
    res.json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/plaid/sync
 * Manually re-syncs transactions from the connected bank.
 */
router.post('/sync', async (req, res, next) => {
  try {
    const transactions = await syncTransactions(req.auth.userId)
    res.json({
      success: true,
      data: { transactionCount: transactions.length, syncedAt: new Date().toISOString() }
    })
  } catch (err) {
    if (err.response?.data?.error_code === 'ITEM_LOGIN_REQUIRED') {
      const user = await User.findById(req.auth.userId)
      if (user?.email) {
        sendSyncFailureEmail(user.email, user.name).catch(console.error)
      }
    }
    next(err)
  }
})

export default router
