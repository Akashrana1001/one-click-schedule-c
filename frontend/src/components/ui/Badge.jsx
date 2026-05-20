const config = {
  business: {
    dot: 'bg-emerald-400',
    text: 'text-emerald-400',
    bg: 'bg-emerald-400/10 border-emerald-400/20',
    label: 'Business',
  },
  personal: {
    dot: 'bg-white/30',
    text: 'text-white/50',
    bg: 'bg-white/5 border-white/10',
    label: 'Personal',
  },
  needs_review: {
    dot: 'bg-amber-400',
    text: 'text-amber-400',
    bg: 'bg-amber-400/10 border-amber-400/20',
    label: 'Review',
  },
}

export default function Badge({ category, className = '' }) {
  const c = config[category] || config.needs_review
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1
        rounded-full text-xs font-medium border
        ${c.bg} ${c.text} ${className}
      `}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  )
}
