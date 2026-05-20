import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import useCounter from '../../hooks/useCounter'

export default function MetricCard({ label, value, prefix = '', suffix = '', color = 'white', sublabel, icon, delay = 0, loading = false }) {
  const [triggered, setTriggered] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setTriggered(true)
        observer.disconnect()
      }
    }, { threshold: 0.3 })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  const numericValue = typeof value === 'number' ? value : 0
  const animated = useCounter(triggered ? numericValue : 0, 1400)

  const colorMap = {
    white: 'text-white',
    emerald: 'text-emerald-400',
    cyan: 'text-cyan-400',
    amber: 'text-amber-400',
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className="glass rounded-2xl p-6 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <p className="text-white/50 text-sm font-medium">{label}</p>
        {icon && <span className="text-white/20 text-xl">{icon}</span>}
      </div>

      {loading ? (
        <div className="h-9 w-32 bg-white/5 rounded-lg animate-pulse" />
      ) : (
        <p className={`text-3xl font-bold tabular-nums tracking-tight ${colorMap[color]}`}>
          {prefix}
          {typeof value === 'number' ? animated.toLocaleString() : value}
          {suffix}
        </p>
      )}

      {sublabel && (
        <p className="text-white/35 text-xs font-medium">{sublabel}</p>
      )}
    </motion.div>
  )
}
