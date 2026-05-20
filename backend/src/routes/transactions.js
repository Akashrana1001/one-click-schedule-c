import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import Transaction from '../models/Transaction.js'

const router = Router()

router.use(requireAuth)

/**
 * GET /api/transactions
 * Fetch all transactions for the authenticated user, sorted by date descending.
 */
router.get('/', async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.auth.userId })
      .sort({ date: -1 })
      .lean()
    
    // We append the virtual `finalCategory` explicitly since lean() strips virtuals,
    // or we can map it here. Let's just map it to be safe.
    const mappedTransactions = transactions.map(t => ({
      ...t,
      finalCategory: t.userCategory ?? t.aiCategory
    }))

    res.json({ success: true, data: mappedTransactions })
  } catch (err) {
    next(err)
  }
})

/**
 * PATCH /api/transactions/:id
 * Override a transaction category manually.
 */
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const { userCategory } = req.body

    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, userId: req.auth.userId },
      { 
        userCategory,
        userOverrideAt: new Date()
      },
      { new: true }
    )

    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' })
    }

    res.json({ success: true, data: transaction })
  } catch (err) {
    next(err)
  }
})

import User from '../models/User.js'

/**
 * GET /api/transactions/export
 * Download transactions as CSV
 */
router.get('/export', async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.userId)
    const isSubscribed = user?.subscriptionStatus === 'active' || user?.subscriptionStatus === 'trialing'
    
    if (!isSubscribed) {
      return res.status(402).json({ success: false, error: 'Subscription required to export CSV' })
    }

    const transactions = await Transaction.find({ userId: req.auth.userId })
      .sort({ date: -1 })
      .lean()

    const headers = ['Date', 'Merchant', 'Description', 'Amount', 'Currency', 'Final Category', 'Schedule C Line', 'AI Confidence', 'AI Reason']
    
    const sanitizeCSV = (str) => {
      let escaped = (str || '').replace(/"/g, '""')
      if (/^[=\-+\@]/.test(escaped)) {
        escaped = "'" + escaped
      }
      return `"${escaped}"`
    }

    const rows = transactions.map(t => {
      const finalCategory = t.userCategory ?? t.aiCategory
      return [
        t.date.toISOString().split('T')[0],
        sanitizeCSV(t.merchantName),
        sanitizeCSV(t.description),
        t.amount,
        t.currency,
        finalCategory || '',
        t.scheduleC_line || '',
        t.aiConfidence || '',
        sanitizeCSV(t.aiReason)
      ].join(',')
    })

    const csv = [headers.join(','), ...rows].join('\n')

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"')
    res.send(csv)
  } catch (err) {
    next(err)
  }
})

export default router
