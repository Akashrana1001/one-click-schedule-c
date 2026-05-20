import { motion } from 'framer-motion'

export default function GlassCard({
  children,
  className = '',
  hover = false,
  glow = null,
  animate = false,
  delay = 0,
  ...props
}) {
  const glowMap = {
    cyan: 'hover:shadow-cyan-400/10',
    emerald: 'hover:shadow-emerald-400/10',
  }

  const base = (
    <div
      className={`
        glass rounded-2xl
        ${hover ? 'glass-hover cursor-pointer' : ''}
        ${glow ? `hover:shadow-lg ${glowMap[glow]}` : ''}
        transition-all duration-300
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )

  if (animate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay, ease: 'easeOut' }}
        className={`
          glass rounded-2xl
          ${hover ? 'glass-hover cursor-pointer' : ''}
          ${glow ? `hover:shadow-lg ${glowMap[glow]}` : ''}
          transition-shadow duration-300
          ${className}
        `}
        {...props}
      >
        {children}
      </motion.div>
    )
  }

  return base
}
