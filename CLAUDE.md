# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**One-Click Schedule C** — A $15/month SaaS for US freelancers that connects their bank (Plaid), categorizes transactions via Claude API, and calculates quarterly tax payments. Full spec in `docs/PRD.md`, technical design in `docs/ARCHITECTURE.md`.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite + Tailwind CSS (NOT Next.js) |
| Backend | Node.js + Express (REST API) |
| Database | MongoDB + Mongoose (Atlas free tier) |
| Auth | Clerk (`@clerk/clerk-react`, `@clerk/express`) |
| Bank | Plaid Node SDK (`plaid`) |
| AI | Anthropic SDK (`@anthropic-ai/sdk`) |
| Payments | Stripe (`stripe`) |
| Email | Resend (`resend`) |
| Hosting | Vercel (frontend) + Railway (backend) |

## Project Structure

```
/frontend   ← React + Vite app
/backend    ← Express API
/docs       ← PRD, architecture, user stories
```

## Dev Commands

### Backend
```bash
cd backend
npm install
npm run dev          # nodemon on port 3001
npm test             # jest
npm test -- --testPathPattern=<file>   # single test file
```

### Frontend
```bash
cd frontend
npm install
npm run dev          # Vite dev server
npm run build        # production build
npm run lint         # ESLint
```

## Environment Variables

**frontend/.env**
```
VITE_API_URL=http://localhost:3001
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

**backend/.env** — see `docs/ARCHITECTURE.md` for full list. Key vars:
- `MONGODB_URI`, `CLERK_SECRET_KEY`, `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ENV`
- `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `ENCRYPTION_KEY` (32-byte hex, for Plaid token AES-256)

## Architecture & Key Flows

### New user signup
Clerk webhook → `POST /api/auth/webhook` → create User in MongoDB → redirect to `/onboarding`

### Bank connection
`POST /api/plaid/link-token` → Plaid Link modal → user authenticates → public_token → `POST /api/plaid/exchange-token` → backend **encrypts** access_token (AES-256) + stores → `syncTransactions()` → `categorizeWithClaude()` → redirect to `/dashboard`

### AI categorization
Fetch uncategorized transactions → batch into groups of 50 → send to Claude API with `CATEGORIZER_PROMPT` (see `docs/CLAUDE.md`) → parse JSON response → update Transaction documents. Model: `claude-sonnet-4-20250514`.

### Tax calculation
Sum `finalCategory === 'business'` transactions → run `calculateTaxLiability(grossIncome, expenses, filingStatus)` → returns `{ netProfit, seTax, federalTax, totalAnnualTax, quarterlyPayment, taxSavings }`. Full implementation in `docs/CLAUDE.md` — this is the core product logic, get it right.

### Stripe subscription
7-day free trial on signup. Webhooks: `customer.subscription.created/deleted`, `invoice.payment_failed`.

## Data Models

**User** — stores `clerkId`, encrypted `plaidAccessToken`, `stripeCustomerId/SubscriptionId`, `filingStatus`, `estimatedAnnualIncome`.

**Transaction** — stores Plaid fields + `aiCategory` / `scheduleC_line` / `aiConfidence` from Claude + `userCategory` (manual override). `finalCategory` = `userCategory ?? aiCategory`.

## Coding Rules

- ES modules (`import/export`) everywhere — no CommonJS
- `async/await` only — no `.then()` chains
- Functional React components + hooks only
- All API responses: `{ success: true, data: {...} }` or `{ success: false, error: "message" }`
- Every DB query must filter by `userId` — users must never see each other's data
- Plaid access tokens: **never** stored plain text — always AES-256 encrypted
- No TypeScript — plain JavaScript throughout
- No UI component libraries — Tailwind utility classes only

## Tailwind Color Conventions

- Primary buttons: `bg-indigo-600 hover:bg-indigo-700 text-white`
- Money/savings: `text-green-600` / `bg-green-50`
- Tax owed: `text-gray-900` (not red — don't make it scary)
- Cards: `bg-white border border-gray-200 rounded-xl`

## Build Order

1. Backend: Express setup → MongoDB → Clerk webhook → Plaid routes → Claude categorization → tax endpoint → Stripe webhook
2. Frontend: Vite setup → Clerk provider → Landing → Onboarding (Plaid Link) → Dashboard → Transactions → Settings

## Plaid Sandbox Test Credentials

Username: `user_good` / Password: `pass_good`

## What's Out of Scope (MVP)

State taxes, Form 1040 filing, multi-person accounts, crypto, investment income, mobile app, receipt scanning, TypeScript.
