import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { connectDB } from './db.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
const PORT = process.env.PORT || 3001

// Trust reverse proxy for correct client IP detection in rate limiting (e.g. Render, Heroku)
app.set('trust proxy', 1)

// Security
app.use(helmet())
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL
    : 'http://localhost:5173',
  credentials: true
}))

// ── Tiered Rate Limiting ──────────────────────────────
// Global: generous baseline for all routes
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' }
})

// Strict: payment and bank-linking mutations (expensive operations)
const strictLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Payment rate limit exceeded. Please wait a moment.' }
})

// Auth: prevent brute-force on webhook and auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts.' }
})

app.use(globalLimiter)

// Body parsing — raw body needed for Stripe webhooks
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }))
app.use(express.json())

// ── Health check ──────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } })
})

// ── Routes ────────────────────────────────────────────
import authRoutes from './routes/auth.js'
import plaidRoutes from './routes/plaid.js'
import transactionRoutes from './routes/transactions.js'
import taxRoutes from './routes/tax.js'
import usersRoutes from './routes/users.js'
import stripeRoutes from './routes/stripe.js'

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/plaid', strictLimiter, plaidRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/tax', taxRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/stripe', strictLimiter, stripeRoutes)

// Global error handler
app.use(errorHandler)

// Start server
async function start() {
  await connectDB()
  app.listen(PORT, () => {
    console.log(`✓ Backend running on http://localhost:${PORT}`)
  })
}

start()

export default app
