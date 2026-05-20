# Product Requirements Document
# One-Click Schedule C

**Version:** 1.0  
**Last Updated:** May 2026  
**Status:** Pre-build / MVP Planning  
**Owner:** Solo founder, building from India, targeting US freelancers

---

## 1. Product Overview

### What We're Building
A web app that connects to a US freelancer's bank account, uses AI to identify business expenses, and tells them exactly how much money to set aside for the IRS each quarter — in under 60 seconds.

### The Core Problem
70+ million US gig workers (Uber drivers, freelancers, consultants, designers, developers) are self-employed. They:
- Overpay taxes because they miss business write-offs
- Don't know how much to save for quarterly taxes
- Can't afford a $300/hr accountant
- Use spreadsheets or nothing at all

### The Solution (One Sentence)
Connect your bank → AI finds your write-offs → see your exact tax liability → done.

### Target User
**Primary:** US-based freelancer/gig worker earning $30k–$150k/year  
**Secondary:** Solo consultants, indie developers, creators monetizing online  
**NOT for:** Corporations, LLCs with employees, people with complex tax situations

---

## 2. Business Model

| Metric | Value |
|---|---|
| Price | $15 USD/month |
| Target (Phase 1) | 200 paying users |
| Revenue at target | $3,000 USD/month (~₹2,50,000 INR) |
| Hosting cost | ~$20–50/month (Vercel + MongoDB Atlas free tiers to start) |
| Profit margin | ~98% at scale |

**Revenue milestones:**
- 50 users = $750/month (covers costs + proof of concept)
- 200 users = $3,000/month (full geo-arbitrage income)
- 500 users = $7,500/month (hire a part-time VA for support)

---

## 3. Core Features (MVP)

### Feature 1: Bank Connection (via Plaid)
- User connects their US bank account securely
- Read-only access — we never move money
- Pull last 90 days of transactions
- Supported banks: Chase, Bank of America, Wells Fargo, Citi + 12,000 others via Plaid

### Feature 2: AI Expense Categorizer (via Claude API)
- Pass raw transactions to Claude API
- Claude labels each transaction as:
  - ✅ Business write-off
  - ❌ Personal (not deductible)
  - ❓ Needs review (mixed use — e.g. phone bill)
- Categories mapped to real Schedule C lines:
  - Advertising, Office expenses, Travel, Meals (50%), Software/subscriptions, Home office, Vehicle

### Feature 3: Tax Liability Calculator
- Inputs: Annual income estimate + identified business expenses
- Outputs:
  - Net profit (income minus write-offs)
  - Self-employment tax owed (15.3% on net profit)
  - Federal income tax estimate (based on 2024 brackets)
  - **Quarterly payment amount** (what to save RIGHT NOW)
- Shows: "You saved $X by tracking these write-offs"

### Feature 4: Dashboard
- Summary cards: Income / Write-offs / Tax owed / Next quarterly due date
- Transaction list with AI category + ability to manually override
- Export to CSV (for their accountant)
- Quarterly due date reminders (email)

### Feature 5: Auth & Subscription
- Sign up / login via Clerk (email + Google)
- Free trial: 7 days, no credit card required
- Paid: $15/month via Stripe
- Cancel anytime

---

## 4. Tech Stack

### Why These Choices
Everything chosen for: (a) free tiers available, (b) Claude Code can build it, (c) well-documented APIs

| Layer | Technology | Why |
|---|---|---|
| Frontend | React + Vite | Fast, Claude Code knows it well |
| Styling | Tailwind CSS | Utility-first, no design system needed |
| Backend | Node.js + Express | Simple REST API |
| Database | MongoDB Atlas | Free 512MB tier, flexible schema |
| Auth | Clerk | Free for <10k users, handles all auth complexity |
| Bank data | Plaid API | Industry standard, sandbox is free |
| AI | Claude API (claude-sonnet-4-20250514) | Best at categorization, cheap at scale |
| Payments | Stripe | Industry standard, easy subscription setup |
| Hosting | Vercel (frontend) + Railway (backend) | Both have free tiers |
| Email | Resend | Free 3,000 emails/month |

---

## 5. User Journey (Happy Path)

```
1. User lands on homepage
   ↓
2. Clicks "Try free for 7 days"
   ↓
3. Signs up with Google (Clerk handles this)
   ↓
4. Sees onboarding: "Connect your bank to find your write-offs"
   ↓
5. Clicks "Connect Bank" → Plaid Link opens → selects bank → logs in
   ↓
6. App pulls 90 days of transactions (takes ~5 seconds)
   ↓
7. Claude API categorizes all transactions (takes ~10 seconds)
   ↓
8. User sees dashboard:
   - "We found $4,200 in business write-offs"
   - "Your tax liability this quarter: $1,847"
   - "Set aside $615 by June 15"
   ↓
9. User reviews transactions, overrides any wrong ones
   ↓
10. User exports CSV or just bookmarks the dashboard
    ↓
11. Day 7: Email reminder → "Your trial ends tomorrow"
    ↓
12. User pays $15 → becomes subscriber
```

---

## 6. Pages / Screens

| Page | Route | Description |
|---|---|---|
| Landing page | `/` | Hero, how it works, pricing, testimonials, CTA |
| Sign up | `/sign-up` | Clerk component |
| Login | `/login` | Clerk component |
| Onboarding | `/onboarding` | Connect bank step |
| Dashboard | `/dashboard` | Main app view |
| Transactions | `/transactions` | Full transaction list with categories |
| Settings | `/settings` | Subscription, profile, disconnect bank |
| Pricing | `/pricing` | Pricing page (also on landing) |

---

## 7. API Endpoints (Backend)

```
POST   /api/auth/webhook          ← Clerk webhook for new users
POST   /api/plaid/link-token      ← Create Plaid Link token
POST   /api/plaid/exchange-token  ← Exchange public token for access token
POST   /api/plaid/sync            ← Pull latest transactions
POST   /api/ai/categorize         ← Send transactions to Claude API
GET    /api/transactions          ← Get user's categorized transactions
PATCH  /api/transactions/:id      ← Manual override a category
GET    /api/tax/summary           ← Get tax liability summary
POST   /api/stripe/webhook        ← Handle subscription events
```

---

## 8. Tax Calculation Logic

```javascript
// Self-employment tax: 15.3% on 92.35% of net profit
// (The 92.35% accounts for the deductible portion of SE tax)

function calculateTaxLiability(grossIncome, businessExpenses) {
  const netProfit = grossIncome - businessExpenses;
  
  // Self-employment tax
  const seBase = netProfit * 0.9235;
  const seTax = seBase * 0.153; // 12.4% SS + 2.9% Medicare
  
  // Deduct half of SE tax from income (IRS rule)
  const adjustedIncome = netProfit - (seTax / 2);
  
  // Federal income tax (2024 brackets, single filer)
  const federalTax = calculateFederalTax(adjustedIncome);
  
  // Standard deduction (2024)
  const standardDeduction = 14600;
  
  const totalTax = seTax + federalTax;
  const quarterlyPayment = totalTax / 4;
  
  return {
    netProfit,
    seTax: Math.round(seTax),
    federalTax: Math.round(federalTax),
    totalAnnualTax: Math.round(totalTax),
    quarterlyPayment: Math.round(quarterlyPayment),
    taxSavings: Math.round(businessExpenses * 0.30) // approx 30% effective rate
  };
}

// 2024 Federal income tax brackets (single filer)
function calculateFederalTax(income) {
  const brackets = [
    { min: 0,      max: 11600,  rate: 0.10 },
    { min: 11600,  max: 47150,  rate: 0.12 },
    { min: 47150,  max: 100525, rate: 0.22 },
    { min: 100525, max: 191950, rate: 0.24 },
    { min: 191950, max: 243725, rate: 0.32 },
    { min: 243725, max: 609350, rate: 0.35 },
    { min: 609350, max: Infinity, rate: 0.37 },
  ];
  // ... progressive calculation
}
```

---

## 9. Claude API Prompt (Categorizer)

```
System: You are a US tax expert specializing in Schedule C for self-employed individuals.
Your job is to categorize bank transactions as business expenses or personal expenses.

Rules:
- Be conservative: when unsure, mark as "needs_review" not "business"
- Common business write-offs: software subscriptions, office supplies, advertising,
  professional services, business travel, 50% of business meals, home office,
  business phone, professional development
- Always personal: groceries, clothing (unless uniform), personal entertainment,
  mortgage/rent (except home office %), personal healthcare

Return JSON array only. No explanation. Format:
[{
  "transaction_id": "...",
  "category": "business" | "personal" | "needs_review",
  "schedule_c_line": "advertising" | "office_expense" | "travel" | "meals" | 
                     "utilities" | "professional_services" | "software" | null,
  "confidence": 0.0–1.0,
  "reason": "one sentence"
}]

User: Categorize these transactions:
[transaction data here]
```

---

## 10. Build Phases

### Phase 1 — Validate (Week 1)
- [ ] Landing page live on Vercel
- [ ] Email waitlist working
- [ ] 50 signups before writing backend code

### Phase 2 — MVP (Weeks 2–4)
- [ ] Auth with Clerk
- [ ] Plaid sandbox integration
- [ ] Claude API categorizer
- [ ] Tax calculator
- [ ] Basic dashboard
- [ ] Stripe subscription

### Phase 3 — Launch (Week 5)
- [ ] Switch Plaid from sandbox to production
- [ ] 10 beta users (free or discounted)
- [ ] Fix bugs from real usage
- [ ] Launch on Twitter, Reddit, ProductHunt

### Phase 4 — Growth (Month 2+)
- [ ] Email reminders before quarterly deadlines
- [ ] Referral program (1 month free per referral)
- [ ] Mobile-optimized PWA
- [ ] Annual plan ($120/year = 2 months free)

---

## 11. Legal & Compliance Notes

⚠️ **Important — must include these disclaimers:**
- "This is not tax advice. Consult a CPA for your specific situation."
- "Tax estimates are approximate and based on standard brackets."
- "One-Click Schedule C is not a licensed tax preparation service."

**Data security:**
- Never store Plaid access tokens in plain text — encrypt at rest
- Never store full bank account numbers
- Users can delete all their data at any time (CCPA compliance)
- Privacy policy and Terms of Service required before launch

---

## 12. Success Metrics

| Metric | Target (Month 1) | Target (Month 3) |
|---|---|---|
| Waitlist signups | 200 | — |
| Paying users | 20 | 200 |
| MRR | $300 | $3,000 |
| Churn rate | <10% | <5% |
| Trial → paid conversion | >20% | >35% |
| Time to first value | <2 min | <90 sec |

---

## 13. What We Are NOT Building (MVP)

- ❌ State income tax calculations (too complex for MVP)
- ❌ Form 1040 filing (we're a calculator, not a filing service)
- ❌ Multi-person / business accounts
- ❌ Crypto transactions
- ❌ Investment income tracking
- ❌ Mobile app (web-first, PWA later)
- ❌ Receipt scanning (bank data only for MVP)
