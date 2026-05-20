import { Link, useLocation } from 'react-router-dom'
import { useAuth, UserButton } from '@clerk/clerk-react'
import { motion } from 'framer-motion'
import Button from '../ui/Button'

const navLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/settings', label: 'Settings' },
]

export default function Navbar({ transparent = false }) {
  const { isSignedIn } = useAuth()
  const location = useLocation()

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`
        fixed top-0 left-0 right-0 z-50
        ${transparent ? 'bg-transparent' : 'glass border-b border-white/[0.06]'}
      `}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to={isSignedIn ? '/dashboard' : '/'} className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 rounded-lg bg-cyan-400 flex items-center justify-center">
            <svg className="w-4 h-4 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="font-semibold text-white text-sm tracking-tight">Schedule C</span>
        </Link>

        {/* Nav links — desktop, authenticated only */}
        {isSignedIn && (
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`
                  px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200
                  ${location.pathname === to
                    ? 'bg-white/10 text-white'
                    : 'text-white/50 hover:text-white hover:bg-white/5'}
                `}
              >
                {label}
              </Link>
            ))}
          </div>
        )}

        {/* Right side */}
        <div className="flex items-center gap-3">
          {isSignedIn ? (
            <UserButton
              appearance={{
                elements: {
                  avatarBox: 'w-8 h-8',
                  userButtonPopoverCard: 'bg-[#111111] border border-white/10',
                },
              }}
            />
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link to="/sign-up">
                <Button variant="primary" size="sm">Try free</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </motion.nav>
  )
}
