import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUser } from '@clerk/clerk-react'
import { motion } from 'framer-motion'
import Layout from '../components/layout/Layout'
import MetricCard from '../components/ui/MetricCard'
import Button from '../components/ui/Button'
import GlassCard from '../components/ui/GlassCard'
import TransactionRow from '../components/TransactionRow'
import useTransactions from '../hooks/useTransactions'
import useTaxSummary from '../hooks/useTaxSummary'

const FILING_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married_jointly', label: 'Married (jointly)' },
  { value: 'head_of_household', label: 'Head of household' },
]

function QuarterlyDueBanner({ date }) {
  if (!date) return null
  const due = new Date(date)
  const now = new Date()
  const daysLeft = Math.ceil((due - now) / (1000 * 60 * 60 * 24))
  if (daysLeft > 30) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-400/10 border border-amber-400/20 mb-6"
    >
      <svg className="w-4 h-4 text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <p className="text-sm text-amber-400 font-medium">
        Quarterly payment due in <strong>{daysLeft} days</strong> — {due.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
      </p>
    </motion.div>
  )
}

export default function Dashboard() {
  const { user } = useUser()
  const { transactions, loading: txLoading, syncing, fetch: fetchTx, sync, override } = useTransactions()
  const { summary, loading: sumLoading, fetch: fetchSummary, updateSettings } = useTaxSummary()
  const [incomeEdit, setIncomeEdit] = useState(false)
  const [incomeInput, setIncomeInput] = useState('')
  const [filingStatus, setFilingStatus] = useState('single')
  const [savingSettings, setSavingSettings] = useState(false)

  useEffect(() => {
    fetchTx()
    fetchSummary()
  }, [fetchTx, fetchSummary])

  useEffect(() => {
    if (summary) {
      setIncomeInput(summary.grossIncome?.toString() || '')
      setFilingStatus(summary.filingStatus || 'single')
    }
  }, [summary])

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      await updateSettings({
        estimatedAnnualIncome: Number(incomeInput),
        filingStatus,
      })
      await fetchSummary()
      setIncomeEdit(false)
    } finally {
      setSavingSettings(false)
    }
  }

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }

  const recentTx = transactions.slice(0, 8)

  return (
    <Layout>
      {/* Page header */}
      <div className="mb-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-3xl font-black text-white tracking-tight">
            {greeting()}{user?.firstName ? `, ${user.firstName}` : ''}.
          </h1>
          <p className="text-white/40 text-sm mt-1">
            {summary?.nextQuarterlyDue
              ? `Next quarterly payment due ${new Date(summary.nextQuarterlyDue).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`
              : 'Here\'s your tax overview.'}
          </p>
        </motion.div>
      </div>

      {/* Due date banner */}
      <QuarterlyDueBanner date={summary?.nextQuarterlyDue} />

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <MetricCard
          label="Gross Income"
          value={summary?.grossIncome || 0}
          prefix="$"
          color="white"
          sublabel="Estimated annual"
          delay={0}
          loading={sumLoading}
        />
        <MetricCard
          label="Business Write-offs"
          value={summary?.totalDeductions || 0}
          prefix="$"
          color="emerald"
          sublabel={`↓ Reduces your tax bill`}
          delay={0.07}
          loading={sumLoading}
        />
        <MetricCard
          label="Est. Tax Owed"
          value={summary?.totalAnnualTax || 0}
          prefix="$"
          color="white"
          sublabel="Annual total"
          delay={0.14}
          loading={sumLoading}
        />
        <MetricCard
          label="Quarterly Payment"
          value={summary?.quarterlyPayment || 0}
          prefix="$"
          color="cyan"
          sublabel={summary?.nextQuarterlyDue
            ? `Due ${new Date(summary.nextQuarterlyDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
            : 'Per quarter'}
          delay={0.21}
          loading={sumLoading}
        />
      </div>

      {/* Savings callout */}
      {summary?.taxSavings > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-400/8 border border-emerald-400/15 mb-8"
        >
          <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          <p className="text-sm text-emerald-400">
            You saved approximately <strong>${summary.taxSavings.toLocaleString()}</strong> by tracking these write-offs.
          </p>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent transactions */}
        <div className="lg:col-span-2">
          <GlassCard animate delay={0.28} className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
              <h2 className="font-semibold text-white text-sm">Recent Transactions</h2>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  loading={syncing}
                  onClick={sync}
                >
                  {syncing ? 'Syncing…' : '↻ Sync'}
                </Button>
                <Link to="/transactions">
                  <Button variant="ghost" size="sm">View all →</Button>
                </Link>
              </div>
            </div>

            {txLoading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-12 bg-white/[0.03] rounded-xl animate-pulse" />
                ))}
              </div>
            ) : recentTx.length === 0 ? (
              <div className="py-16 flex flex-col items-center gap-3 text-center px-6">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-2xl">🏦</div>
                <p className="text-white/40 text-sm">No transactions yet.</p>
                <Link to="/onboarding">
                  <Button variant="secondary" size="sm">Connect your bank</Button>
                </Link>
              </div>
            ) : (
              <div className="px-2 py-2">
                {recentTx.map((tx, i) => (
                  <TransactionRow
                    key={tx._id}
                    transaction={tx}
                    onOverride={override}
                    index={i}
                  />
                ))}
              </div>
            )}
          </GlassCard>
        </div>

        {/* Settings panel */}
        <div className="space-y-4">
          {/* Tax settings */}
          <GlassCard animate delay={0.32} className="p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Tax Settings</h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-white/40 font-medium block mb-1.5">Filing Status</label>
                <select
                  value={filingStatus}
                  onChange={(e) => setFilingStatus(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/40 transition-colors"
                >
                  {FILING_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value} className="bg-[#1A1A1A]">{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-white/40 font-medium block mb-1.5">Estimated Annual Income</label>
                {incomeEdit ? (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-sm">$</span>
                      <input
                        type="number"
                        value={incomeInput}
                        onChange={(e) => setIncomeInput(e.target.value)}
                        className="w-full bg-white/5 border border-cyan-400/30 rounded-xl pl-6 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400/60 transition-colors"
                        placeholder="80000"
                        autoFocus
                      />
                    </div>
                    <Button variant="primary" size="sm" loading={savingSettings} onClick={handleSaveSettings}>Save</Button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIncomeEdit(true)}
                    className="w-full flex items-center justify-between px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl hover:border-white/20 transition-colors group"
                  >
                    <span className="text-sm text-white">
                      {summary?.grossIncome ? `$${summary.grossIncome.toLocaleString()}` : 'Not set'}
                    </span>
                    <svg className="w-3 h-3 text-white/20 group-hover:text-white/50 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                )}
              </div>

              {(filingStatus !== (summary?.filingStatus || 'single')) && !incomeEdit && (
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  loading={savingSettings}
                  onClick={handleSaveSettings}
                >
                  Recalculate
                </Button>
              )}
            </div>
          </GlassCard>

          {/* Tax breakdown */}
          {summary && (
            <GlassCard animate delay={0.38} className="p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Tax Breakdown</h3>
              <div className="space-y-3">
                {[
                  { label: 'Net Profit', value: summary.netProfit, color: 'text-white' },
                  { label: 'Self-Employment Tax', value: summary.seTax, color: 'text-white/70' },
                  { label: 'Federal Income Tax', value: summary.federalTax, color: 'text-white/70' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs text-white/40">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color}`}>
                      ${(value || 0).toLocaleString()}
                    </span>
                  </div>
                ))}
                <div className="border-t border-white/[0.06] pt-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Quarterly Payment</span>
                  <span className="text-base font-bold text-cyan-400 tabular-nums">
                    ${(summary.quarterlyPayment || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </Layout>
  )
}
