# One-Click Schedule C

> AI-powered tax write-off finder for US freelancers. Connect your bank → find your deductions → know exactly what to save for the IRS.

---

## Quick Start (for Claude Code)

Read `CLAUDE.md` first. It has everything you need to build this correctly.

Then read `PRD.md` for the full product spec and `ARCHITECTURE.md` for the technical design.

---

## What This App Does

1. **Connect bank** — User links their US bank account via Plaid (read-only, secure)
2. **AI categorizes** — Claude API analyzes every transaction and labels it as a business expense or personal
3. **Tax math** — App calculates exact quarterly tax payment owed
4. **Clear answer** — "Set aside $615 by June 15" — done

---

## Monetization

- $15 USD/month subscription
- 7-day free trial
- Target: 200 US freelancers = $3,000/month

---

## Tech Stack

```
Frontend:  React + Vite + Tailwind CSS
Backend:   Node.js + Express
Database:  MongoDB Atlas
Auth:      Clerk
Bank:      Plaid API
AI:        Anthropic Claude API
Payments:  Stripe
Hosting:   Vercel (frontend) + Railway (backend)
```

---

## Project Docs

| File | What it contains |
|---|---|
| `CLAUDE.md` | **Start here.** Full instructions for Claude Code |
| `PRD.md` | Product requirements, features, user journey, build phases |
| `ARCHITECTURE.md` | Tech design, data models, API endpoints, env vars |
| `README.md` | This file |

---

## Environment Setup

Copy `.env.example` to `.env` in both `/frontend` and `/backend` and fill in your keys:

- **Clerk** — clerk.com (free)
- **Plaid** — plaid.com (use sandbox for development)
- **Anthropic** — console.anthropic.com
- **Stripe** — stripe.com (use test mode)
- **MongoDB** — mongodb.com/atlas (free 512MB)
- **Resend** — resend.com (free 3k emails/month)

---

## Quarterly Tax Deadlines (remind users of these)

| Quarter | Period | Due Date |
|---|---|---|
| Q1 | Jan–Mar | April 15 |
| Q2 | Apr–May | June 17 |
| Q3 | Jun–Aug | September 16 |
| Q4 | Sep–Dec | January 15 (next year) |

---

## Legal Disclaimer

This app provides estimates only and is not tax advice. Users should consult a CPA for their specific situation. One-Click Schedule C is not a licensed tax preparation service.
