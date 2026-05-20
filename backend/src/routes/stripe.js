import { Router } from 'express'
import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { createCheckoutSession, cancelSubscription, handleWebhook } from '../services/stripeService.js'

const router = Router()

/**
 * POST /api/stripe/webhook
 * Stripe webhook endpoint (must use raw body parsing)
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const signature = req.headers['stripe-signature']
  try {
    await handleWebhook(req.body, signature)
    res.json({ received: true })
  } catch (err) {
    console.error('Webhook error:', err.message)
    res.status(400).send(`Webhook Error: ${err.message}`)
  }
})

// All routes below require authentication
router.use(requireAuth)

/**
 * POST /api/stripe/create-checkout
 * Creates a new Stripe Checkout session and returns the URL.
 */
router.post('/create-checkout', async (req, res, next) => {
  try {
    const { returnUrl } = req.body
    if (!returnUrl) {
      return res.status(400).json({ success: false, error: 'returnUrl is required' })
    }

    // Validate returnUrl to prevent Open Redirect vulnerability
    const allowedOrigin = process.env.NODE_ENV === 'production' 
      ? (process.env.FRONTEND_URL || 'https://')
      : 'http://localhost:5173'

    if (!returnUrl.startsWith(allowedOrigin)) {
      return res.status(400).json({ success: false, error: 'Invalid returnUrl origin' })
    }

    const url = await createCheckoutSession(req.auth.userId, returnUrl)
    res.json({ success: true, url })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/stripe/subscription
 * Cancels the active subscription for the authenticated user.
 */
router.delete('/subscription', async (req, res, next) => {
  try {
    await cancelSubscription(req.auth.userId)
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
})

export default router
