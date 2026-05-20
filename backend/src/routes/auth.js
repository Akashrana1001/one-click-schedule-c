import { Router } from 'express'
import { Webhook } from 'svix'
import User from '../models/User.js'

import { sendWelcomeEmail } from '../services/emailService.js'

const router = Router()

/**
 * POST /api/auth/webhook
 * Clerk sends webhooks here when users are created/updated/deleted.
 * We verify the Svix signature and create a User document in MongoDB.
 */
router.post('/webhook', async (req, res) => {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET

  if (!WEBHOOK_SECRET || WEBHOOK_SECRET === 'whsec_placeholder') {
    console.error('CLERK_WEBHOOK_SECRET not set')
    return res.status(500).json({ success: false, error: 'Webhook secret not configured' })
  }

  // Verify Svix signature
  const svixHeaders = {
    'svix-id': req.headers['svix-id'],
    'svix-timestamp': req.headers['svix-timestamp'],
    'svix-signature': req.headers['svix-signature']
  }

  let event
  try {
    const wh = new Webhook(WEBHOOK_SECRET)
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
    event = wh.verify(body, svixHeaders)
  } catch (err) {
    console.error('Webhook verification failed:', err.message)
    return res.status(400).json({ success: false, error: 'Invalid webhook signature' })
  }

  // Handle events
  try {
    if (event.type === 'user.created') {
      const { id, email_addresses, first_name, last_name } = event.data
      const email = email_addresses?.[0]?.email_address || ''
      const name = [first_name, last_name].filter(Boolean).join(' ')

      await User.findOneAndUpdate(
        { clerkId: id },
        { clerkId: id, email, name },
        { upsert: true, new: true }
      )
      console.log(`✓ User created: ${email}`)
      
      // Trigger async welcome email
      if (email) {
        sendWelcomeEmail(email, first_name).catch(console.error)
      }
    }

    if (event.type === 'user.deleted') {
      const { id } = event.data
      await User.findOneAndDelete({ clerkId: id })
      console.log(`✓ User deleted: ${id}`)
    }

    res.json({ success: true })
  } catch (err) {
    console.error('Webhook handler error:', err.message)
    res.status(500).json({ success: false, error: 'Webhook handler failed' })
  }
})

export default router
