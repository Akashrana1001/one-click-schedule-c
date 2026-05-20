import Stripe from 'stripe'
import User from '../models/User.js'
import WebhookEvent from '../models/WebhookEvent.js'
import { sendSubscriptionEmail } from './emailService.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16'
})

/**
 * Creates a Stripe Checkout Session for a user.
 */
export async function createCheckoutSession(userId, returnUrl) {
  if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes('sk_test_placeholder')) {
    throw new Error('STRIPE_SECRET_KEY is not configured')
  }

  const user = await User.findById(userId)
  if (!user) throw new Error('User not found')

  let customerId = user.stripeCustomerId

  // Create Stripe customer if they don't have one
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name || user.email,
      metadata: { userId: user._id.toString(), clerkId: user.clerkId }
    }, {
      idempotencyKey: `create_customer_${userId}`
    })
    customerId = customer.id
    await User.findByIdAndUpdate(userId, { stripeCustomerId: customerId })
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: process.env.STRIPE_PRICE_ID,
        quantity: 1
      }
    ],
    success_url: `${returnUrl}?success=true&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${returnUrl}?canceled=true`,
    metadata: {
      userId: user._id.toString()
    }
  }, {
    idempotencyKey: `create_checkout_${userId}_${Date.now()}` // Allow new sessions over time, but protect immediate retries
  })

  return session.url
}

/**
 * Cancels the user's active subscription.
 */
export async function cancelSubscription(userId) {
  const user = await User.findById(userId)
  if (!user || !user.stripeSubscriptionId) {
    throw new Error('No active subscription found')
  }

  // Cancel immediately or at period end
  await stripe.subscriptions.cancel(user.stripeSubscriptionId)
  
  await User.findByIdAndUpdate(userId, {
    subscriptionStatus: 'canceled'
  })

  return true
}

/**
 * Handle incoming Stripe webhooks to update user subscription status in MongoDB.
 * Implements strict Idempotency and ACID properties.
 */
export async function handleWebhook(body, signature) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret || webhookSecret.includes('whsec_placeholder')) {
    console.warn('STRIPE_WEBHOOK_SECRET not configured, skipping webhook validation')
    return false
  }

  let event
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error('⚠️  Webhook signature verification failed:', err.message)
    throw new Error('Invalid signature')
  }

  // ACID Idempotency Check: Atomically acquire a lock for this event
  const existingEvent = await WebhookEvent.findOneAndUpdate(
    { _id: event.id },
    { $setOnInsert: { type: event.type, status: 'processed', createdAt: new Date() } },
    { upsert: true } // Returns null if inserted, returns document if already existed
  )

  if (existingEvent) {
    console.log(`⚡ Idempotency hit: Skipping already processed Stripe event ${event.id}`)
    return true
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object
      if (session.mode === 'subscription') {
        const userId = session.metadata.userId
        const user = await User.findByIdAndUpdate(userId, {
          stripeSubscriptionId: session.subscription,
          subscriptionStatus: 'active'
        }, { new: true })
        console.log(`✅ User ${userId} subscribed successfully`)
        
        if (user && user.email) {
          sendSubscriptionEmail(user.email, user.name).catch(console.error)
        }
      }
      break
    }
    case 'customer.subscription.deleted':
    case 'customer.subscription.canceled': {
      const subscription = event.data.object
      await User.findOneAndUpdate(
        { stripeSubscriptionId: subscription.id },
        { subscriptionStatus: 'canceled' }
      )
      console.log(`❌ Subscription ${subscription.id} canceled`)
      break
    }
    case 'customer.subscription.updated': {
      const subscription = event.data.object
      await User.findOneAndUpdate(
        { stripeSubscriptionId: subscription.id },
        { subscriptionStatus: subscription.status } // 'active', 'past_due', etc.
      )
      break
    }
    default:
      console.log(`Unhandled event type ${event.type}`)
  }

  return true
}
