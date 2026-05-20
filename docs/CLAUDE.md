# CLAUDE.md
# Instructions for Claude Code

This file tells you everything about this project so you can help build it correctly.
Read this before writing any code.

---

## What We're Building

**One-Click Schedule C** — A web app for US freelancers that:
1. Connects to their bank account (via Plaid API)
2. Uses AI (Claude API) to identify business tax write-offs
3. Calculates their quarterly tax liability
4. Shows them exactly how much to set aside for the IRS

**Business model:** $15 USD/month subscription. Target: 200 US freelancers.

---

## Tech Stack — Use Exactly These

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React + Vite | NOT Next.js |
| Styling | Tailwind CSS | Use utility classes only |
| Backend | Node.js + Express | Simple REST API |
| Database | MongoDB + Mongoose | Atlas free tier |
| Auth | Clerk | Use @clerk/clerk-react and @clerk/express |
| Bank data | Plaid Node SDK | plaid npm package |
| AI | Anthropic SDK | @anthropic-ai/sdk |
| Payments | Stripe | stripe npm package |
| Email | Resend | resend npm package |
| Frontend hosting | Vercel | |
| Backend hosting | Railway | |

---

## Project Structure

```
/frontend   ← React app (Vite)
/backend    ← Express API
```

Always put frontend code in `/frontend/src/` and backend code in `/backend/src/`.

---

## Coding Standards

### General
- Use ES modules (`import/export`), not CommonJS (`require`)
- Use `async/await`, never `.then()` chains
- Always handle errors with try/catch
- Never hardcode API keys — always use `process.env.VARIABLE_NAME`

### React
- Use functional components only (no class components)
- Use hooks: useState, useEffect, useCallback, custom hooks
- Put reusable components in `/frontend/src/components/ui/`
- Put page components in `/frontend/src/pages/`
- Use React Router v6 for routing

### Express
- Each route group in its own file under `/backend/src/routes/`
- Business logic in `/backend/src/services/`
- MongoDB models in `/backend/src/models/`
- Always validate request body before processing
- Always return consistent JSON: `{ success: true, data: {...} }` or `{ success: false, error: "message" }`

### Tailwind
- Mobile-first responsive design
- Use these color conventions for this app:
  - Primary action buttons: `bg-indigo-600 hover:bg-indigo-700 text-white`
  - Success/money saved: `text-green-600` or `bg-green-50`
  - Tax owed / alerts: `text-red-600` or `bg-red-50`
  - Neutral cards: `bg-white border border-gray-200 rounded-xl`

---

## Key Workflows to Implement

### 1. New user signs up
```
Clerk handles signup → Clerk webhook fires → 
POST /api/auth/webhook → Create User in MongoDB → 
Redirect to /onboarding
```

### 2. User connects bank
```
Frontend calls POST /api/plaid/link-token →
Backend returns link_token →
Frontend opens Plaid Link modal →
User authenticates with bank →
Plaid returns public_token →
Frontend calls POST /api/plaid/exchange-token →
Backend stores encrypted access_token →
Backend immediately calls syncTransactions() →
Backend calls categorizeWithClaude() →
Frontend redirects to /dashboard
```

### 3. AI categorization
```
Get uncategorized transactions from DB →
Batch into groups of 50 →
Send to Claude API with system prompt →
Parse JSON response →
Update transactions in DB →
Return to frontend
```

### 4. Tax calculation
```
Get all 'business' category transactions →
Sum them = total deductions →
Get user's estimated annual income →
Run calculateTaxLiability() function →
Return { netProfit, seTax, federalTax, quarterlyPayment, savings }
```

---

## Important Files to Know About

- `PRD.md` — Full product requirements (what to build and why)
- `ARCHITECTURE.md` — System design, data models, environment variables
- `backend/src/services/claudeService.js` — Claude API integration
- `backend/src/services/taxService.js` — Tax calculation logic
- `backend/src/models/Transaction.js` — Transaction data model
- `frontend/src/pages/Dashboard.jsx` — Main app screen

---

## The Tax Calculation Logic

This is the core of the product. Get this right.

```javascript
function calculateTaxLiability(grossIncome, totalBusinessExpenses, filingStatus = 'single') {
  const netProfit = grossIncome - totalBusinessExpenses;
  
  // Self-employment tax (both employer + employee share)
  const seBase = netProfit * 0.9235; // IRS rule: multiply by 92.35%
  const seTax = seBase * 0.153;       // 15.3% = 12.4% SS + 2.9% Medicare
  
  // Deduct half of SE tax (IRS allows this deduction)
  const seDeduction = seTax / 2;
  const adjustedGrossIncome = netProfit - seDeduction;
  
  // Standard deduction (2024)
  const standardDeduction = filingStatus === 'married_jointly' ? 29200 : 14600;
  const taxableIncome = Math.max(0, adjustedGrossIncome - standardDeduction);
  
  // Federal income tax (progressive brackets, 2024, single filer)
  const federalTax = calculateFederalIncomeTax(taxableIncome, filingStatus);
  
  const totalAnnualTax = seTax + federalTax;
  const quarterlyPayment = totalAnnualTax / 4;
  const taxSavings = Math.round(totalBusinessExpenses * 0.30); // approximate
  
  return {
    grossIncome: Math.round(grossIncome),
    totalDeductions: Math.round(totalBusinessExpenses),
    netProfit: Math.round(netProfit),
    seTax: Math.round(seTax),
    federalTax: Math.round(federalTax),
    totalAnnualTax: Math.round(totalAnnualTax),
    quarterlyPayment: Math.round(quarterlyPayment),
    taxSavings,
    nextQuarterlyDue: getNextQuarterlyDueDate()
  };
}

// 2024 quarterly tax deadlines
function getNextQuarterlyDueDate() {
  const now = new Date();
  const year = now.getFullYear();
  const deadlines = [
    new Date(year, 3, 15),  // April 15 (Q1)
    new Date(year, 5, 17),  // June 17 (Q2)
    new Date(year, 8, 16),  // Sept 16 (Q3)
    new Date(year + 1, 0, 15) // Jan 15 next year (Q4)
  ];
  return deadlines.find(d => d > now) || deadlines[deadlines.length - 1];
}
```

---

## Claude API System Prompt for Categorization

Use this exact prompt in `claudeService.js`:

```javascript
const CATEGORIZER_PROMPT = `You are a US tax expert specializing in IRS Schedule C for self-employed individuals.
Categorize each bank transaction as a business expense or personal expense.

BUSINESS write-offs (deductible on Schedule C):
- Software/SaaS subscriptions used for work (Adobe, Figma, Notion, GitHub, AWS, etc.)
- Advertising and marketing (Google Ads, Facebook Ads, Canva, etc.)
- Professional services (lawyers, accountants, contractors)
- Business travel (flights, hotels, Uber/Lyft for business, parking)
- Business meals with clients (50% deductible — still mark as 'business')
- Office supplies and equipment
- Business phone (proportional use)
- Professional development (courses, books, conferences)
- Domain names, hosting, software licenses

ALWAYS PERSONAL (not deductible):
- Groceries and personal food
- Personal clothing (unless required uniform)
- Personal entertainment (Netflix, Spotify for personal use)
- Personal travel/vacations
- Mortgage or rent (unless home office — mark as needs_review)
- Personal medical/dental
- Personal insurance

NEEDS REVIEW (ambiguous):
- Mixed-use items (personal phone, home internet)
- Large purchases over $500 (may need to be depreciated)
- Anything you're genuinely unsure about

Return ONLY a valid JSON array. No markdown, no explanation. Format:
[{
  "transaction_id": "string",
  "category": "business" | "personal" | "needs_review",
  "schedule_c_line": "advertising" | "car_truck" | "commissions" | "insurance" | 
                     "legal_professional" | "office_expense" | "rent_lease" | 
                     "repairs_maintenance" | "supplies" | "taxes_licenses" | 
                     "travel" | "meals" | "utilities" | "wages" | "other" | null,
  "confidence": 0.95,
  "reason": "Brief reason (max 10 words)"
}]`;
```

---

## What NOT to Do

- ❌ Don't use Next.js (use React + Vite)
- ❌ Don't store Plaid access tokens in plain text (encrypt them)
- ❌ Don't skip error handling on API routes
- ❌ Don't make the tax calculation client-side only (do it server-side too)
- ❌ Don't forget to add the userId check on every database query
- ❌ Don't use any UI component library (use Tailwind only)
- ❌ Don't add state tax calculations (out of scope for MVP)
- ❌ Don't use TypeScript (plain JavaScript for speed)

---

## UI Design Guidelines

The app should feel like a premium fintech product — clean, trustworthy, numbers-forward.

**Color palette:**
- Background: `#F9FAFB` (gray-50)
- Cards: `#FFFFFF` with `border border-gray-200`
- Primary: Indigo (`indigo-600`)
- Money/savings: Green (`green-600`)
- Tax owed: A neutral dark (`gray-900`) — don't make it scary red

**Key screens to nail:**
1. **Landing page** — Clear headline, "30 seconds" hook, show the savings number big
2. **Dashboard** — 4 metric cards at top (Income / Write-offs / Tax owed / Quarterly payment), transaction list below
3. **Onboarding** — Single focused step: "Connect your bank"

**Metric card example (for dashboard):**
```jsx
<div className="bg-white border border-gray-200 rounded-xl p-6">
  <p className="text-sm text-gray-500 mb-1">Business write-offs</p>
  <p className="text-3xl font-semibold text-gray-900">${writeoffs.toLocaleString()}</p>
  <p className="text-sm text-green-600 mt-1">↓ Reduces your tax bill</p>
</div>
```

---

## Build Order (Follow This Sequence)

1. **Backend first:**
   - Express app setup + MongoDB connection
   - User model + Clerk webhook route
   - Plaid link-token + exchange-token routes
   - Transaction sync + Claude categorization
   - Tax calculation endpoint
   - Stripe webhook

2. **Frontend second:**
   - Vite + React + Tailwind setup
   - Clerk provider + auth routes
   - Landing page
   - Onboarding (Plaid Link)
   - Dashboard page
   - Transaction list page
   - Settings page

3. **Test with Plaid sandbox** — Use these test credentials:
   - Username: `user_good`
   - Password: `pass_good`

---

## Current Status

- [ ] Project scaffolded
- [ ] Backend running locally
- [ ] Plaid sandbox connected
- [ ] Claude categorization working
- [ ] Frontend routing set up
- [ ] Dashboard rendering real data
- [ ] Stripe subscription working
- [ ] Deployed to Vercel + Railway

# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.