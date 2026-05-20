import { motion } from 'framer-motion'

const variants = {
  primary: 'bg-cyan-400 hover:bg-cyan-300 text-black font-semibold shadow-lg shadow-cyan-400/20 hover:shadow-cyan-400/40',
  secondary: 'glass glass-hover text-white font-medium',
  ghost: 'text-white/60 hover:text-white hover:bg-white/5 font-medium',
  danger: 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-medium',
  emerald: 'bg-emerald-400 hover:bg-emerald-300 text-black font-semibold shadow-lg shadow-emerald-400/20',
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-base rounded-xl',
  xl: 'px-8 py-4 text-base rounded-2xl',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className = '',
  children,
  ...props
}) {
  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      transition={{ duration: 0.15 }}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2
        transition-all duration-200
        disabled:opacity-40 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {children}
    </motion.button>
  )
}
