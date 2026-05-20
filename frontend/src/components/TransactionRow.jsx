import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Badge from './ui/Badge'

const CATEGORIES = ['business', 'personal', 'needs_review']
const LABELS = { business: 'Business', personal: 'Personal', needs_review: 'Needs Review' }

const merchantInitial = (name) => (name ? name.charAt(0).toUpperCase() : '?')
const colorHash = (name) => {
  const colors = ['bg-cyan-400/20 text-cyan-300', 'bg-emerald-400/20 text-emerald-300', 'bg-violet-400/20 text-violet-300', 'bg-amber-400/20 text-amber-300', 'bg-rose-400/20 text-rose-300']
  let hash = 0
  for (let i = 0; i < (name?.length || 0); i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

export default function TransactionRow({ transaction, onOverride, index = 0 }) {
  const [showMenu, setShowMenu] = useState(false)
  const [saving, setSaving] = useState(false)

  const {
    _id,
    merchantName,
    description,
    amount,
    date,
    finalCategory,
    aiCategory,
    scheduleC_line,
    aiReason,
    userCategory,
  } = transaction

  const displayCategory = finalCategory || aiCategory || 'needs_review'
  const isOverridden = !!userCategory
  const formattedDate = new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const displayName = merchantName || description || 'Unknown'

  const handleOverride = async (category) => {
    if (category === displayCategory) { setShowMenu(false); return }
    setSaving(true)
    try {
      await onOverride(_id, category)
    } finally {
      setSaving(false)
      setShowMenu(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04, ease: 'easeOut' }}
      className="group flex items-center gap-4 px-4 py-3.5 rounded-xl hover:bg-white/[0.03] transition-colors duration-200 relative"
    >
      {/* Avatar */}
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-semibold ${colorHash(displayName)}`}>
        {merchantInitial(displayName)}
      </div>

      {/* Merchant + reason */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white truncate">{displayName}</p>
          {isOverridden && (
            <span className="text-[10px] text-white/25 font-medium shrink-0">edited</span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <p className="text-xs text-white/35 truncate">{aiReason || scheduleC_line || formattedDate}</p>
        </div>
      </div>

      {/* Category badge + override */}
      <div className="relative shrink-0">
        <button
          onClick={() => setShowMenu((v) => !v)}
          className="flex items-center gap-1"
          title="Change category"
        >
          <Badge category={displayCategory} />
          <svg className="w-3 h-3 text-white/20 group-hover:text-white/40 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        <AnimatePresence>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-1 z-20 glass rounded-xl overflow-hidden min-w-[140px] shadow-xl shadow-black/50"
              >
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => handleOverride(cat)}
                    disabled={saving}
                    className={`
                      w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left transition-colors
                      ${cat === displayCategory ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}
                    `}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cat === 'business' ? 'bg-emerald-400' : cat === 'personal' ? 'bg-white/30' : 'bg-amber-400'}`} />
                    {LABELS[cat]}
                    {cat === displayCategory && (
                      <svg className="ml-auto w-3 h-3 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Amount + date */}
      <div className="text-right shrink-0 min-w-[70px]">
        <p className={`text-sm font-semibold tabular-nums ${displayCategory === 'business' ? 'text-emerald-400' : 'text-white'}`}>
          ${Math.abs(amount).toFixed(2)}
        </p>
        <p className="text-xs text-white/30">{formattedDate}</p>
      </div>
    </motion.div>
  )
}
