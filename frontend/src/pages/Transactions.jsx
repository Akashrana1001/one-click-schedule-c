import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Layout from '../components/layout/Layout'
import Button from '../components/ui/Button'
import TransactionRow from '../components/TransactionRow'
import useTransactions from '../hooks/useTransactions'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'business', label: 'Business' },
  { key: 'personal', label: 'Personal' },
  { key: 'needs_review', label: 'Review' },
]

function FilterTab({ active, onClick, children, count }) {
  return (
    <button
      onClick={onClick}
      className={`
        relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium
        transition-all duration-200
        ${active ? 'tab-active' : 'tab-inactive'}
      `}
    >
      {children}
      {count > 0 && (
        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full
          ${active ? 'bg-white/20 text-white' : 'bg-white/5 text-white/30'}`}>
          {count}
        </span>
      )}
      {active && (
        <motion.div
          layoutId="filter-indicator"
          className="absolute inset-0 bg-white/8 rounded-xl -z-10"
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        />
      )}
    </button>
  )
}

export default function Transactions() {
  const [filter, setFilter] = useState('all')
  const { transactions, loading, syncing, fetch, sync, override, exportCsv } = useTransactions()
  const [exporting, setExporting] = useState(false)

  useEffect(() => { fetch() }, [fetch])

  const counts = useMemo(() => ({
    all: transactions.length,
    business: transactions.filter((t) => (t.finalCategory || t.aiCategory) === 'business').length,
    personal: transactions.filter((t) => (t.finalCategory || t.aiCategory) === 'personal').length,
    needs_review: transactions.filter((t) => (t.finalCategory || t.aiCategory) === 'needs_review').length,
  }), [transactions])

  const filtered = useMemo(() => {
    if (filter === 'all') return transactions
    return transactions.filter((t) => (t.finalCategory || t.aiCategory) === filter)
  }, [transactions, filter])

  // Group by month
  const grouped = useMemo(() => {
    const groups = {}
    filtered.forEach((tx) => {
      const key = new Date(tx.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      if (!groups[key]) groups[key] = []
      groups[key].push(tx)
    })
    return Object.entries(groups)
  }, [filtered])

  const handleExport = async () => {
    setExporting(true)
    try { await exportCsv() } finally { setExporting(false) }
  }

  return (
    <Layout
      title="Transactions"
      subtitle={`${transactions.length} transactions · ${counts.business} business`}
      actions={
        <>
          <Button variant="secondary" size="sm" loading={syncing} onClick={sync}>
            ↻ Sync
          </Button>
          <Button variant="secondary" size="sm" loading={exporting} onClick={handleExport}>
            ↓ Export CSV
          </Button>
        </>
      }
    >
      {/* Sticky filter bar */}
      <div className="sticky top-16 z-30 -mx-4 px-4 py-3 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/[0.04] mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FILTERS.map(({ key, label }) => (
            <FilterTab
              key={key}
              active={filter === key}
              onClick={() => setFilter(key)}
              count={key !== 'all' ? counts[key] : 0}
            >
              {label}
            </FilterTab>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 bg-white/[0.03] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-24 flex flex-col items-center gap-3 text-center">
          <div className="w-14 h-14 rounded-2xl glass flex items-center justify-center text-3xl">🔍</div>
          <p className="text-white/40 text-sm">No {filter !== 'all' ? filter : ''} transactions found.</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={filter}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {grouped.map(([month, txs]) => (
              <div key={month}>
                <div className="flex items-center gap-3 mb-2">
                  <p className="text-xs font-semibold text-white/25 uppercase tracking-widest">{month}</p>
                  <div className="flex-1 h-px bg-white/[0.04]" />
                  <p className="text-xs text-white/25 tabular-nums">
                    {txs.filter((t) => (t.finalCategory || t.aiCategory) === 'business').length} business ·{' '}
                    ${txs.filter((t) => (t.finalCategory || t.aiCategory) === 'business')
                      .reduce((s, t) => s + t.amount, 0).toFixed(0)}
                  </p>
                </div>
                <div className="glass rounded-2xl overflow-hidden px-2 py-2">
                  {txs.map((tx, i) => (
                    <TransactionRow
                      key={tx._id}
                      transaction={tx}
                      onOverride={override}
                      index={i}
                    />
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </Layout>
  )
}
