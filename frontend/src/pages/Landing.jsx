import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/layout/Navbar'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

// --- Animated Transaction Demo ---
const DEMO_TRANSACTIONS = [
  { id: 1, merchant: 'Adobe Creative Cloud', amount: 54.99, category: 'business', line: 'Software' },
  { id: 2, merchant: 'Chipotle', amount: 13.47, category: 'personal', line: null },
  { id: 3, merchant: 'Amazon Web Services', amount: 127.34, category: 'business', line: 'Cloud Services' },
  { id: 4, merchant: 'Spotify Premium', amount: 9.99, category: 'personal', line: null },
  { id: 5, merchant: 'Figma Pro', amount: 15.00, category: 'business', line: 'Design Tools' },
]

function TransactionDemoItem({ tx, revealed, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: index * 0.18, ease: 'easeOut' }}
      className="flex items-center gap-3 py-2.5"
    >
      <div className="w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center text-xs font-bold text-white/50 shrink-0">
        {tx.merchant.charAt(0)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-white truncate">{tx.merchant}</p>
        {revealed && tx.line && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[10px] text-emerald-400/70"
          >
            {tx.line}
          </motion.p>
        )}
      </div>
      <p className="text-xs font-semibold tabular-nums text-white/70 shrink-0">${tx.amount.toFixed(2)}</p>
      <AnimatePresence>
        {revealed ? (
          <motion.div
            key="badge"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="shrink-0"
          >
            <Badge category={tx.category} />
          </motion.div>
        ) : (
          <motion.div
            key="loading"
            className="w-16 h-5 bg-white/5 rounded-full animate-pulse shrink-0"
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function TransactionDemo() {
  const [revealed, setRevealed] = useState(0)
  const total = DEMO_TRANSACTIONS.filter((t) => t.category === 'business').reduce((s, t) => s + t.amount, 0)

  useEffect(() => {
    if (revealed >= DEMO_TRANSACTIONS.length) {
      const reset = setTimeout(() => setRevealed(0), 3000)
      return () => clearTimeout(reset)
    }
    const t = setTimeout(() => setRevealed((v) => v + 1), revealed === 0 ? 1200 : 650)
    return () => clearTimeout(t)
  }, [revealed])

  const foundSoFar = DEMO_TRANSACTIONS.slice(0, revealed)
    .filter((t) => t.category === 'business')
    .reduce((s, t) => s + t.amount, 0)

  return (
    <div className="glass rounded-2xl overflow-hidden w-full max-w-sm mx-auto">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-glow" />
          <span className="text-xs font-medium text-white/50">AI Categorizing…</span>
        </div>
        <AnimatePresence mode="wait">
          {foundSoFar > 0 && (
            <motion.span
              key={foundSoFar}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs font-semibold text-emerald-400 tabular-nums"
            >
              ${foundSoFar.toFixed(2)} found
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Transactions */}
      <div className="px-4 divide-y divide-white/[0.04]">
        {DEMO_TRANSACTIONS.map((tx, i) => (
          <TransactionDemoItem key={tx.id} tx={tx} revealed={i < revealed} index={i} />
        ))}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-white/[0.06] bg-emerald-400/5">
        <AnimatePresence mode="wait">
          {revealed >= DEMO_TRANSACTIONS.length ? (
            <motion.div
              key="done"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-between"
            >
              <span className="text-xs text-emerald-400 font-medium">Write-offs found</span>
              <span className="text-sm font-bold text-emerald-400 tabular-nums">${total.toFixed(2)}</span>
            </motion.div>
          ) : (
            <motion.p key="scanning" className="text-xs text-white/30 text-center">
              Scanning transactions…
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// --- How It Works ---
const STEPS = [
  {
    icon: '🏦',
    title: 'Connect your bank',
    desc: 'Secure, read-only access via Plaid. We never move or store your banking credentials.',
  },
  {
    icon: '✦',
    title: 'AI finds your write-offs',
    desc: 'Claude AI scans every transaction and maps it to the correct IRS Schedule C line.',
  },
  {
    icon: '📊',
    title: 'Know your exact number',
    desc: 'See your quarterly tax payment, total deductions, and how much you saved — instantly.',
  },
]

// --- Pricing ---
const FEATURES = [
  'Bank-level encryption via Plaid',
  'AI categorization with Schedule C lines',
  'Quarterly tax payment calculator',
  'Manual override on any transaction',
  'CSV export for your accountant',
  'Quarterly deadline reminders',
]

// --- Trust badges ---
const TRUST = [
  { icon: '🔒', label: '256-bit encryption' },
  { icon: '👁', label: 'Read-only bank access' },
  { icon: '🚫', label: 'Data never sold' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white overflow-x-hidden">
      <Navbar transparent />

      {/* ── HERO ── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-4 hero-grid overflow-hidden">
        {/* Glow */}
        <div className="absolute inset-0 hero-glow pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cyan-400/5 blur-[120px] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto w-full grid lg:grid-cols-2 gap-16 items-center pt-24">
          {/* Left: Copy */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs font-medium text-cyan-400 border border-cyan-400/20 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse-glow" />
                AI-powered tax tool for freelancers
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] mb-6"
            >
              Find every{' '}
              <span className="text-gradient-emerald">write-off.</span>
              <br />
              Pay less{' '}
              <span className="text-gradient-cyan">taxes.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32 }}
              className="text-white/50 text-lg leading-relaxed max-w-lg mb-10"
            >
              Connect your bank and our AI instantly identifies every business deduction
              on Schedule C — then tells you exactly what to set aside for the IRS.
              In under 60 seconds.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.42 }}
              className="flex flex-col sm:flex-row gap-3 mb-8"
            >
              <Link to="/sign-up">
                <Button variant="primary" size="xl" className="glow-cyan w-full sm:w-auto">
                  Try free for 7 days
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Button>
              </Link>
              <Button variant="secondary" size="xl">
                See how it works
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.55 }}
              className="flex items-center gap-6"
            >
              {TRUST.map(({ icon, label }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <span className="text-sm">{icon}</span>
                  <span className="text-xs text-white/35 font-medium">{label}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right: Animated demo */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-radial from-cyan-400/10 via-transparent to-transparent blur-2xl rounded-full scale-110" />
            <TransactionDemo />

            {/* Floating stats */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.8, duration: 0.4 }}
              className="absolute -bottom-6 -left-4 glass rounded-xl px-4 py-3 shadow-xl hidden sm:block"
            >
              <p className="text-[10px] text-white/40 font-medium">Avg. savings per user</p>
              <p className="text-xl font-bold text-emerald-400 tabular-nums">$3,240 / yr</p>
            </motion.div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
            className="w-5 h-8 rounded-full border border-white/15 flex items-start justify-center pt-1.5"
          >
            <div className="w-1 h-1.5 rounded-full bg-white/40" />
          </motion.div>
        </motion.div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-32 px-4">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <p className="text-cyan-400 text-sm font-semibold tracking-widest uppercase mb-4">How it works</p>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
              From bank to tax number<br />
              <span className="text-white/30">in three steps.</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map(({ icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.12 }}
                className="glass rounded-2xl p-6 relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/[0.02] rounded-full -translate-y-8 translate-x-8 group-hover:bg-cyan-400/5 transition-colors duration-500" />
                <div className="text-3xl mb-5">{icon}</div>
                <div className="w-6 h-px bg-cyan-400/40 mb-4" />
                <h3 className="font-semibold text-white mb-2">{title}</h3>
                <p className="text-white/40 text-sm leading-relaxed">{desc}</p>
                <div className="absolute top-4 right-4 text-white/10 text-2xl font-black">0{i + 1}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SOCIAL PROOF STAT BAR ── */}
      <section className="py-16 px-4">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto glass rounded-2xl px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-center"
        >
          {[
            { value: '$3,240', label: 'Avg. annual savings' },
            { value: '< 60s', label: 'Time to first result' },
            { value: '12,000+', label: 'Supported banks' },
            { value: '99.9%', label: 'Uptime SLA' },
          ].map(({ value, label }) => (
            <div key={label}>
              <p className="text-2xl font-black text-white mb-1">{value}</p>
              <p className="text-xs text-white/35 font-medium">{label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="py-32 px-4">
        <div className="max-w-lg mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <p className="text-cyan-400 text-sm font-semibold tracking-widest uppercase mb-4">Pricing</p>
            <h2 className="text-4xl font-black tracking-tight">
              Simple. Transparent.
            </h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass rounded-2xl overflow-hidden"
          >
            {/* Cyan top accent */}
            <div className="h-1 bg-gradient-to-r from-cyan-400 via-cyan-300 to-emerald-400" />

            <div className="p-8">
              <div className="flex items-end gap-1 mb-1">
                <span className="text-5xl font-black text-white">$15</span>
                <span className="text-white/40 mb-2">/month</span>
              </div>
              <p className="text-white/40 text-sm mb-8">7-day free trial · No credit card required</p>

              <ul className="space-y-3 mb-8">
                {FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm text-white/70">
                    <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>

              <Link to="/sign-up" className="block">
                <Button variant="primary" size="lg" className="w-full glow-cyan">
                  Start free trial
                </Button>
              </Link>
              <p className="text-center text-xs text-white/25 mt-3">Cancel anytime from settings. No questions asked.</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/[0.06] py-10 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-cyan-400 flex items-center justify-center">
              <svg className="w-3 h-3 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="text-white/40 text-sm">One-Click Schedule C</span>
          </div>
          <p className="text-white/20 text-xs text-center">
            This is not tax advice. Consult a CPA for your specific situation.
            One-Click Schedule C is not a licensed tax preparation service.
          </p>
          <p className="text-white/20 text-xs">© {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  )
}
