import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getTaxSummary } from '../services/taxService.js'

const router = Router()

router.use(requireAuth)

/**
 * GET /api/tax/summary
 * Returns the aggregated tax summary for the dashboard.
 */
router.get('/summary', async (req, res, next) => {
  try {
    const summary = await getTaxSummary(req.auth.userId)
    res.json({ success: true, data: summary })
  } catch (err) {
    next(err)
  }
})

export default router
