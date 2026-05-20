# User Stories
# One-Click Schedule C

These are written from the perspective of the user. Use these to decide what to build next.

---

## Epic 1 — Onboarding

**US-1.1** — As a new user, I can sign up with my Google account in one click so I don't have to create a password.

**US-1.2** — As a new user, after signing up I see a single clear step: "Connect your bank account" so I know exactly what to do next.

**US-1.3** — As a new user, I can connect my US bank account using Plaid without sharing my password with the app.

**US-1.4** — As a new user, after connecting my bank I automatically see my transactions categorized within 30 seconds.

**US-1.5** — As a new user, I can start a 7-day free trial without entering a credit card.

---

## Epic 2 — Dashboard

**US-2.1** — As a user, I can see my total business write-offs for the current year at a glance.

**US-2.2** — As a user, I can see exactly how much to set aside for my next quarterly tax payment (with the due date).

**US-2.3** — As a user, I can see how much money I've saved in taxes by tracking my write-offs (vs. not tracking them).

**US-2.4** — As a user, I can see my dashboard update automatically when I sync new transactions.

---

## Epic 3 — Transactions

**US-3.1** — As a user, I can see all my bank transactions in a list, each labeled as "Business" or "Personal" by AI.

**US-3.2** — As a user, I can see WHY the AI labeled a transaction the way it did (short reason).

**US-3.3** — As a user, I can manually change a transaction's category if the AI got it wrong.

**US-3.4** — As a user, I can filter transactions by: All / Business / Personal / Needs Review.

**US-3.5** — As a user, I can export all my categorized transactions as a CSV to send to my accountant.

**US-3.6** — As a user, I can sync new transactions at any time by clicking a "Sync" button.

---

## Epic 4 — Tax Calculation

**US-4.1** — As a user, I can enter my estimated annual income so the app can calculate my tax bracket.

**US-4.2** — As a user, I see a breakdown of: gross income → minus write-offs → net profit → self-employment tax → federal income tax → total owed.

**US-4.3** — As a user, I see my quarterly payment amount prominently, not just my annual tax.

**US-4.4** — As a user, I can change my filing status (single, married, head of household) and see the tax recalculate.

---

## Epic 5 — Subscription

**US-5.1** — As a trial user, I can see a countdown showing how many days are left in my free trial.

**US-5.2** — As a trial user, I can upgrade to paid ($15/month) with one click using Stripe.

**US-5.3** — As a paid user, I receive a receipt via email after each monthly charge.

**US-5.4** — As a user, I can cancel my subscription at any time from the Settings page.

**US-5.5** — As a user, I can disconnect my bank account and delete all my data at any time.

---

## Epic 6 — Reminders (Post-MVP)

**US-6.1** — As a user, I receive an email 2 weeks before each quarterly tax deadline with my current payment amount.

**US-6.2** — As a user, I receive a monthly email summary of new write-offs found.

---

## Acceptance Criteria Examples

### US-1.4 (Bank connects, sees results in 30 seconds)
- ✅ After Plaid Link closes, user sees a loading state "Finding your write-offs..."
- ✅ Within 30 seconds, dashboard is populated with real data
- ✅ At least 90 days of transactions shown
- ✅ Every transaction has a category (business/personal/needs_review)
- ✅ Tax summary card shows quarterly payment amount
- ❌ Not acceptable: blank screen or generic error

### US-3.3 (Manual category override)
- ✅ Each transaction row has a way to change its category
- ✅ Change is saved immediately (no page reload)
- ✅ Tax summary recalculates automatically after the change
- ✅ User's override persists on next visit
- ❌ Not acceptable: override is lost on refresh
