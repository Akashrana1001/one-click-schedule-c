import mongoose from 'mongoose'

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // From Plaid
  plaidTransactionId: {
    type: String,
    required: true,
    unique: true
  },
  date: {
    type: Date,
    required: true
  },
  merchantName: String,
  description: String,         // raw bank description
  amount: Number,              // positive = expense, negative = income
  currency: {
    type: String,
    default: 'USD'
  },
  plaidCategory: [String],     // Plaid's own categories

  // From Claude AI
  aiCategory: {
    type: String,
    enum: ['business', 'personal', 'needs_review', null],
    default: null
  },
  scheduleC_line: {
    type: String,
    enum: [
      'advertising', 'car_truck', 'commissions', 'insurance',
      'legal_professional', 'office_expense', 'rent_lease',
      'repairs_maintenance', 'supplies', 'taxes_licenses',
      'travel', 'meals', 'utilities', 'wages', 'other', null
    ],
    default: null
  },
  aiConfidence: {
    type: Number,
    min: 0,
    max: 1,
    default: null
  },
  aiReason: String,

  // User override
  userCategory: {
    type: String,
    enum: ['business', 'personal', 'needs_review', null],
    default: null
  },
  userOverrideAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
})

// finalCategory: user override takes priority over AI
transactionSchema.virtual('finalCategory').get(function () {
  return this.userCategory ?? this.aiCategory
})

// Compound index for user-scoped queries sorted by date
transactionSchema.index({ userId: 1, date: -1 })

export default mongoose.model('Transaction', transactionSchema)
