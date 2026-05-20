import { motion } from 'framer-motion'
import Navbar from './Navbar'
import BottomNav from './BottomNav'

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
}

export default function Layout({ children, title, subtitle, actions }) {
  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      <Navbar />

      <motion.main
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-28 md:pb-12"
      >
        {(title || subtitle || actions) && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              {title && <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>}
              {subtitle && <p className="text-white/40 text-sm mt-1">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-3">{actions}</div>}
          </div>
        )}
        {children}
      </motion.main>

      <BottomNav />
    </div>
  )
}
