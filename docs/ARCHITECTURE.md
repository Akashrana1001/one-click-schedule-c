# Technical Architecture
# One-Click Schedule C

## Project Structure

```
one-click-schedule-c/
├── frontend/                    # React + Vite app
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/              # Reusable UI components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── TransactionList.jsx
│   │   │   ├── TaxSummary.jsx
│   │   │   ├── PlaidLink.jsx
│   │   │   └── OnboardingFlow.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Transactions.jsx
│   │   │   ├── Settings.jsx
│   │   │   └── Onboarding.jsx
│   │   ├── hooks/
│   │   │   ├── usePlaid.js
│   │   │   ├── useTransactions.js
│   │   │   └── useTaxSummary.js
│   │   ├── lib/
│   │   │   ├── api.js           # Axios instance + API calls
│   │   │   └── taxCalculator.js # Client-side tax math
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── backend/                     # Node.js + Express API
│   ├── src/
│   │   ├── routes/
│   │   │   ├── plaid.js
│   │   │   ├── transactions.js
│   │   │   ├── ai.js
│   │   │   ├── tax.js
│   │   │   └── stripe.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Transaction.js
│   │   ├── services/
│   │   │   ├── plaidService.js
│   │   │   ├── claudeService.js
│   │   │   ├── taxService.js
│   │   │   └── stripeService.js
│   │   ├── middleware/
│   │   │   ├── auth.js          # Clerk JWT verification
│   │   │   └── errorHandler.js
│   │   └── app.js
│   ├── .env.example
│   └── package.json
│
├── CLAUDE.md                    # Instructions for Claude Code
├── PRD.md                       # This product doc
├── ARCHITECTURE.md              # This file
└── README.md
```

---

## Data Models

### User (MongoDB)
```javascript
{
  _id: ObjectId,
  clerkId: String,           // Clerk user ID (primary key from auth)
  email: String,
  name: String,
  
  // Plaid
  plaidAccessToken: String,  // ENCRYPTED - never plain text
  plaidItemId: String,
  bankName: String,
  bankConnectedAt: Date,
  lastSyncAt: Date,
  
  // Stripe
  stripeCustomerId: String,
  stripeSubscriptionId: String,
  subscriptionStatus: String, // 'trialing' | 'active' | 'canceled' | 'past_due'
  trialEndsAt: Date,
  
  // Tax settings
  filingStatus: String,       // 'single' | 'married_jointly' | 'head_of_household'
  estimatedAnnualIncome: Number,
  
  createdAt: Date,
  updatedAt: Date
}
```

### Transaction (MongoDB)
```javascript
{
  _id: ObjectId,
  userId: ObjectId,           // ref: User
  
  // From Plaid
  plaidTransactionId: String, // unique
  date: Date,
  merchantName: String,
  description: String,        // raw bank description
  amount: Number,             // positive = expense, negative = income
  currency: String,           // 'USD'
  plaidCategory: [String],    // Plaid's own categories
  
  // From Claude AI
  aiCategory: String,         // 'business' | 'personal' | 'needs_review'
  scheduleC_line: String,     // e.g. 'advertising', 'office_expense'
  aiConfidence: Number,       // 0.0 - 1.0
  aiReason: String,
  
  // User override
  userCategory: String,       // if user manually changed it
  userOverrideAt: Date,
  
  // Final resolved category (userCategory takes priority over aiCategory)
  finalCategory: String,      // computed field
  
  createdAt: Date,
  updatedAt: Date
}
```

---

## Environment Variables

### Frontend (.env)
```bash
VITE_API_URL=http://localhost:3001
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

### Backend (.env)
```bash
# Server
PORT=3001
NODE_ENV=development

# Database
MONGODB_URI=mongodb+srv://...

# Auth (Clerk)
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...

# Plaid
PLAID_CLIENT_ID=...
PLAID_SECRET=...           # Use sandbox secret for dev
PLAID_ENV=sandbox          # Change to 'production' for launch

# AI
ANTHROPIC_API_KEY=sk-ant-...

# Payments
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...  # Your $15/month price ID

# Encryption (for Plaid tokens)
ENCRYPTION_KEY=...         # 32-byte random hex string

# Email
RESEND_API_KEY=re_...
FROM_EMAIL=hello@yourapp.com
```

---

## Key Technical Decisions

### Why Clerk for auth?
- Handles email verification, Google OAuth, session management
- Free up to 10,000 monthly active users
- Works perfectly with React + Express
- Webhooks notify us when users sign up → create their DB record

### Why Plaid?
- Industry standard for US bank connections
- Free sandbox for development (no real bank needed while building)
- Production costs: ~$0.30 per connected account per month (fine at our scale)
- Users already trust it — used by Venmo, Robinhood, etc.

### Why Claude API for categorization?
- Understands merchant names better than rule-based systems
- Can be prompted to follow IRS Schedule C categories specifically
- Cost: ~$0.003 per 1,000 tokens. Categorizing 200 transactions ≈ $0.05 per user sync
- At 200 users syncing monthly: ~$10/month in AI costs

### Why MongoDB?
- Flexible schema (transactions from different banks have different shapes)
- Free 512MB on Atlas (enough for ~500 users)
- Easy to query by userId, date ranges

---

## Plaid Integration Flow

```
1. Frontend calls POST /api/plaid/link-token
   ↓
2. Backend creates link_token via Plaid API
   (link_token is temporary, expires in 30 min)
   ↓
3. Frontend opens Plaid Link modal with link_token
   ↓
4. User selects bank + enters credentials (Plaid handles this, we never see password)
   ↓
5. Plaid returns public_token to our frontend
   ↓
6. Frontend sends public_token to POST /api/plaid/exchange-token
   ↓
7. Backend exchanges for permanent access_token
   (encrypt and store in User document)
   ↓
8. Backend calls POST /api/plaid/sync to pull transactions
   ↓
9. Transactions saved to DB
   ↓
10. POST /api/ai/categorize called automatically
    ↓
11. Claude API categorizes all transactions
    ↓
12. Categories saved back to Transaction documents
    ↓
13. Frontend refreshes dashboard
```

---

## Claude API Batching Strategy

Don't send one transaction at a time — batch them.

```javascript
// In claudeService.js
async function categorizeTransactions(transactions) {
  // Send in batches of 50 to avoid token limits
  const BATCH_SIZE = 50;
  const batches = chunkArray(transactions, BATCH_SIZE);
  
  const results = [];
  for (const batch of batches) {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: CATEGORIZER_SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `Categorize these ${batch.length} transactions:\n${JSON.stringify(batch)}`
      }]
    });
    
    const parsed = JSON.parse(response.content[0].text);
    results.push(...parsed);
  }
  
  return results;
}
```

---

## Stripe Subscription Setup

1. Create product in Stripe dashboard: "One-Click Schedule C"
2. Create price: $15 USD/month recurring
3. Set up 7-day free trial on the price
4. Configure webhook endpoint: `POST /api/stripe/webhook`
5. Listen for these events:
   - `customer.subscription.created` → mark user as active
   - `customer.subscription.deleted` → mark user as canceled
   - `invoice.payment_failed` → send dunning email

---

## Security Checklist

- [ ] Plaid access tokens encrypted with AES-256 before storing
- [ ] All API routes protected with Clerk JWT middleware
- [ ] MongoDB connection uses SSL
- [ ] Rate limiting on all endpoints (express-rate-limit)
- [ ] Input validation on all request bodies (zod or express-validator)
- [ ] Stripe webhooks verified with signature
- [ ] Clerk webhooks verified with signature
- [ ] CORS configured to allow only your frontend domain
- [ ] Environment variables never committed to git (.gitignore)
- [ ] Users can only access their own data (userId check on every query)
