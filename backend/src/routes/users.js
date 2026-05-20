import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import User from '../models/User.js'

const router = Router()

router.use(requireAuth)

/**
 * GET /api/users/me
 * Get current user profile and subscription status.
 */
router.get('/me', async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.userId)
    if (!user) return res.status(404).json({ success: false, error: 'User not found' })
    res.json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
})

/**
 * PATCH /api/users/me
 * Update user settings (e.g., estimatedAnnualIncome, filingStatus).
 */
router.patch('/me', async (req, res, next) => {
  try {
    const { estimatedAnnualIncome, filingStatus } = req.body

    const updateFields = {}
    if (estimatedAnnualIncome !== undefined) {
      updateFields.estimatedAnnualIncome = Number(estimatedAnnualIncome)
    }
    if (filingStatus !== undefined) {
      updateFields.filingStatus = filingStatus
    }

    const user = await User.findByIdAndUpdate(
      req.auth.userId,
      { $set: updateFields },
      { new: true }
    )

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' })
    }

    res.json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
})

export default router
