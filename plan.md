# Plan.md — One-Click Schedule C
## 10-Phase Build Plan

---

## Phase 1 — Project Scaffolding

**Goal:** Empty repo → both apps running locally with no errors.

**Backend (`/backend`)**
- Initialize Node.js project, install all dependencies:
  `express`, `mongoose`, `dotenv`, `cors`, `helmet`, `express-rate-limit`,
  `@clerk/express`, `plaid`, `@anthropic-ai/sdk`, `stripe`, `resend`, `crypto-js`, `zod`
- Entry point `src/app.js` — Express server on port 3001
- MongoDB connection via Mongoose (`src/db.js`)
- Health check route: `GET /api/health`
- `.env.example` with all required keys (see `docs/ARCHITECTURE.md`)
- Global error handler middleware (`src/middleware/errorHandler.js`)

**Frontend (`/frontend`)**
- Initialize React + Vite project, install:
  `react-router-dom`, `@clerk/clerk-react`, `axios`, `react-plaid-link`
- Tailwind CSS configured
- Axios instance (`src/lib/api.js`) pointing at `VITE_API_URL`
- App shell with React Router v6 — stub routes for all 7 pages
- `.env.example` with `VITE_API_URL` and `VITE_CLERK_PUBLISHABLE_KEY`

**Verify:** `npm run dev` works in both. Browser shows blank app. Backend returns `{ success: true }` on `/api/health`.

---

## Phase 2 — Auth & User Management

**Goal:** Users can sign up / log in. New signups auto-create a MongoDB record.

**Backend**
- User model (`src/models/User.js`) — full schema from `docs/ARCHITECTURE.md`
- Clerk JWT middleware (`src/middleware/auth.js`) — protects all `/api` routes except webhooks
- `POST /api/auth/webhook` — Clerk webhook, verifies signature, creates User document on `user.created` event

**Frontend**
- Wrap app in `<ClerkProvider>`
- `/sign-up` and `/login` routes using Clerk's hosted components
- `<SignedIn>` / `<SignedOut>` guards — unauthenticated users bounce to `/login`
- After sign-up, redirect to `/onboarding`

**Verify:** Sign up with Google → User document appears in MongoDB Atlas → redirected to `/onboarding` (stub page OK).

---

## Phase 3 — Landing Page

**Goal:** Public-facing marketing page live and convincing.

**Frontend only** (`/frontend/src/pages/Landing.jsx`)

Sections (top to bottom):
1. **Hero** — Headline: "Find every tax write-off. Know exactly what to save." + "Try free for 7 days" CTA
2. **How It Works** — 3 steps with icons: Connect bank → AI finds write-offs → See your number
3. **The Number** — Mock dashboard screenshot / animated card showing "$4,200 in write-offs found"
4. **Pricing** — Single plan: $15/month, 7-day free trial, feature list, CTA
5. **Disclaimer footer** — "Not tax advice. Consult a CPA."

Style: Indigo primary, gray-50 background, white cards. Mobile-first.

**Verify:** Page looks professional on mobile and desktop. CTA button routes to `/sign-up`.

---

## Phase 4 — Plaid Integration (Bank Connection)

**Goal:** User connects real (sandbox) bank. Transactions land in MongoDB.

**Backend**
- Transaction model (`src/models/Transaction.js`) — full schema from `docs/ARCHITECTURE.md`
- `plaidService.js`:
  - `createLinkToken(userId)` — returns Plaid link_token
  - `exchangePublicToken(publicToken, userId)` — exchanges → encrypts access_token with AES-256 → stores on User
  - `syncTransactions(userId)` — pulls last 90 days, upserts into Transaction collection
- Routes (`src/routes/plaid.js`):
  - `POST /api/plaid/link-token`
  - `POST /api/plaid/exchange-token` (calls sync automatically after exchange)
  - `POST /api/plaid/sync` (manual re-sync)

**Frontend**
- Onboarding page (`/frontend/src/pages/Onboarding.jsx`) — single focused screen
- `<PlaidLink>` component using `react-plaid-link`
- On success: sends public_token to backend, shows loading state "Finding your write-offs...", then redirects to `/dashboard`

**Verify:** Use Plaid sandbox credentials (`user_good` / `pass_good`). Transactions visible in MongoDB after connect.

---

## Phase 5 — AI Categorization (Claude API)

**Goal:** Every transaction gets a category, Schedule C line, and confidence score from Claude.

**Backend**
- `claudeService.js`:
  - `categorizeTransactions(transactions)` — batches 50 at a time, sends to `claude-sonnet-4-20250514` with the exact `CATEGORIZER_PROMPT` from `docs/CLAUDE.md`
  - Parses JSON response, updates Transaction documents with `aiCategory`, `scheduleC_line`, `aiConfidence`, `aiReason`
- Called automatically at end of `syncTransactions()`
- `POST /api/ai/categorize` — manual re-categorization endpoint
- `PATCH /api/transactions/:id` — user manual override (sets `userCategory`, updates `finalCategory`)
- `GET /api/transactions` — returns all user transactions, sorted by date desc

**Frontend**
- Transactions page (`/frontend/src/pages/Transactions.jsx`):
  - List with merchant name, amount, date, AI category badge, reason tooltip
  - Filter tabs: All / Business / Personal / Needs Review
  - Inline category override dropdown per row (saves immediately via PATCH)

**Verify:** After Plaid connect, every transaction has `aiCategory`. Override a transaction → change persists on refresh.

---

## Phase 6 — Tax Calculation Engine

**Goal:** App shows users their exact quarterly tax liability.

**Backend**
- `taxService.js` — implement `calculateTaxLiability(grossIncome, businessExpenses, filingStatus)` exactly as specified in `docs/CLAUDE.md`:
  - Self-employment tax (15.3% on 92.35% of net profit)
  - Deduct half of SE tax from AGI
  - 2024 federal brackets (all 7 brackets, progressive calculation)
  - 2024 standard deductions ($14,600 single / $29,200 married)
  - Returns: `netProfit`, `seTax`, `federalTax`, `totalAnnualTax`, `quarterlyPayment`, `taxSavings`, `nextQuarterlyDue`
- `GET /api/tax/summary` — reads user's `estimatedAnnualIncome` + `filingStatus` from DB, sums `finalCategory === 'business'` transactions, returns full tax object
- `PATCH /api/users/me` — let user update `estimatedAnnualIncome` and `filingStatus`

**Frontend**
- Tax summary hook (`src/hooks/useTaxSummary.js`) — fetches from `/api/tax/summary`
- Tax breakdown component — shows: Gross income → Write-offs → Net profit → SE tax → Federal tax → Total owed → Quarterly payment

**Verify:** Correct quarterly payment for a $80k freelancer with $5k in expenses (cross-check manually).

---

## Phase 7 — Dashboard

**Goal:** Main app screen shows everything at a glance.

**Frontend** (`/frontend/src/pages/Dashboard.jsx`)

4 metric cards at top:
1. **Estimated annual income** (editable inline)
2. **Business write-offs** (sum of business transactions) — green
3. **Quarterly tax owed** — gray-900
4. **Next quarterly due** (date from `getNextQuarterlyDueDate()`)

Below cards:
- "You saved $X by tracking these write-offs" callout
- Recent transactions list (last 10) with link to full transactions page
- "Sync transactions" button — calls `POST /api/plaid/sync`, shows loading spinner, refreshes data

Filing status selector — recalculates tax on change.

**Verify:** Dashboard numbers update correctly after manual override on Transactions page.

---

## Phase 8 — Stripe Subscription

**Goal:** Trial countdown visible. Users can subscribe and cancel.

**Backend**
- `stripeService.js` — create customer, create subscription with 7-day trial
- `POST /api/stripe/webhook` — verify Stripe signature, handle:
  - `customer.subscription.created` → set `subscriptionStatus: 'active'`
  - `customer.subscription.deleted` → set `subscriptionStatus: 'canceled'`
  - `invoice.payment_failed` → send dunning email via Resend
- `POST /api/stripe/create-subscription` — creates Stripe customer + subscription, returns `clientSecret` for payment element
- `DELETE /api/stripe/subscription` — cancels at period end

**Frontend**
- Trial banner on Dashboard — "X days left in your free trial. Upgrade →"
- Settings page (`/frontend/src/pages/Settings.jsx`):
  - Subscription status card: trial countdown or "Active subscriber"
  - "Upgrade to $15/month" button → Stripe Payment Element modal
  - "Cancel subscription" button (with confirmation)
  - "Disconnect bank" button (clears `plaidAccessToken` from DB)
  - "Delete my account" button (deletes all user data — CCPA)

**Verify:** Stripe test card `4242 4242 4242 4242` completes checkout. Webhook fires. User status updates in DB.

---

## Phase 9 — Polish, CSV Export & Email

**Goal:** App feels complete and production-ready for beta users.

**Backend**
- `GET /api/transactions/export` — generates CSV of all categorized transactions (date, merchant, amount, category, schedule C line)
- Resend email integration:
  - Trial ending email (Day 6 of trial) — triggered by Stripe webhook or cron
  - Quarterly deadline reminder (2 weeks before each deadline) — use a simple date check on sync

**Frontend**
- CSV export button on Transactions page — triggers download
- Empty states: no bank connected, no transactions, loading skeletons
- Error states: failed sync, categorization error
- Mobile responsiveness pass on all pages

**Stretch (if time allows):**
- Animated number counters on Dashboard metric cards
- Toast notifications for sync complete / override saved

**Verify:** CSV opens correctly in Excel. Emails render properly in Gmail.

---

## Phase 10 — Deployment & Launch Prep

**Goal:** App live on Vercel + Railway. Ready for real users.

**Deployment**
- Frontend → Vercel: connect GitHub repo, set env vars, deploy
- Backend → Railway: connect GitHub repo, set env vars, configure health check, deploy
- Set `PLAID_ENV=production` and apply for Plaid production access
- Point `VITE_API_URL` to Railway backend URL

**Security checklist** (from `docs/ARCHITECTURE.md`):
- [ ] Plaid tokens encrypted (AES-256)
- [ ] All API routes behind Clerk JWT middleware
- [ ] Rate limiting on all endpoints
- [ ] Input validation (Zod) on all request bodies
- [ ] Stripe + Clerk webhooks verified with signatures
- [ ] CORS locked to Vercel frontend domain only
- [ ] `.gitignore` includes all `.env` files

**Legal**
- Disclaimer footer on all authenticated pages: "This is not tax advice. Consult a CPA."
- Privacy policy page + Terms of Service page (can use a generator for v1)

**Verify:** Full happy-path test on production: sign up → connect bank → see dashboard → upgrade → cancel. No console errors.

---

## Summary

| Phase | What ships | Estimated effort |
|---|---|---|
| 1 | Scaffolding — both apps running | Small |
| 2 | Auth + user creation | Small |
| 3 | Landing page | Medium |
| 4 | Plaid bank connection | Medium |
| 5 | Claude AI categorization | Medium |
| 6 | Tax calculation engine | Medium |
| 7 | Dashboard | Medium |
| 8 | Stripe subscription | Medium |
| 9 | CSV export + email + polish | Small |
| 10 | Deployment + launch prep | Small |

**Build order rule:** Always complete backend for a phase before building its frontend. Never skip a phase.
