import mongoose from 'mongoose'

/**
 * Stores processed webhook event IDs to ensure idempotency.
 * This guarantees ACID properties by preventing double-processing of payments.
 */
const webhookEventSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // Stripe or Clerk Event ID
  type: { type: String, required: true },
  status: { type: String, default: 'processed' },
  createdAt: { type: Date, default: Date.now }
})

export default mongoose.models.WebhookEvent || mongoose.model('WebhookEvent', webhookEventSchema)
