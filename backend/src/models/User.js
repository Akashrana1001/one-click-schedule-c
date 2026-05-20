import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  clerkId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  email: {
    type: String,
    required: true
  },
  name: {
    type: String,
    default: ''
  },

  // Plaid
  plaidAccessToken: String,   // ENCRYPTED — never plain text
  plaidItemId: String,
  bankName: String,
  bankConnectedAt: Date,
  lastSyncAt: Date,

  // Stripe
  stripeCustomerId: String,
  stripeSubscriptionId: String,
  subscriptionStatus: {
    type: String,
    enum: ['trialing', 'active', 'canceled', 'past_due', null],
    default: null
  },
  trialEndsAt: Date,

  // Tax settings
  filingStatus: {
    type: String,
    enum: ['single', 'married_jointly', 'head_of_household'],
    default: 'single'
  },
  estimatedAnnualIncome: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
})

export default mongoose.model('User', userSchema)
