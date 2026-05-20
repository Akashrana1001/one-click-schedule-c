import { clerkClient, verifyToken } from '@clerk/express'
import User from '../models/User.js'

/**
 * Clerk JWT auth middleware.
 * Extracts the userId from the Clerk session and attaches it to req.auth.
 * Protected routes use this to identify the current user.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Missing authorization token' })
    }

    const token = authHeader.split(' ')[1]

    // Verify the JWT using Clerk's backend SDK
    const { sub: clerkId } = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY
    })

    if (!clerkId) {
      return res.status(401).json({ success: false, error: 'Invalid token' })
    }

    let user = await User.findOne({ clerkId })
    if (!user) {
      // Self-heal: If the webhook failed, create a shell user dynamically
      try {
        const clerkUser = await clerkClient.users.getUser(clerkId)
        const email = clerkUser.emailAddresses[0]?.emailAddress || ''
        const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') || 'User'

        user = await User.findOneAndUpdate(
          { clerkId },
          { clerkId, email, name },
          { upsert: true, new: true }
        )
      } catch (err) {
        console.error('Failed to auto-heal user:', err.message)
        return res.status(401).json({ success: false, error: 'User not found in database' })
      }
    }

    req.auth = { userId: user._id.toString(), clerkId }
    next()
  } catch (err) {
    console.error('Auth middleware error:', err.message)
    return res.status(401).json({ success: false, error: 'Unauthorized' })
  }
}
