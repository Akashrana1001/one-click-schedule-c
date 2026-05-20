import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@clerk/clerk-react'
import { motion } from 'framer-motion'
import { usePlaidLink } from 'react-plaid-link'
import Button from '../components/ui/Button'
import usePlaid from '../hooks/usePlaid'
import { toast } from 'react-hot-toast'

const TRUST_ITEMS = [
  {
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
    title: 'Read-only access',
    desc: 'We can only view transactions. We can never move or access your money.',
  },
  {
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: 'Bank-level encryption',
    desc: 'Your credentials go directly to Plaid via 256-bit TLS. We never see your password.',
  },
  {
    icon: (
      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    ),
    title: 'Delete anytime',
    desc: 'Disconnect your bank and delete all your data instantly from Settings.',
  },
]

function PlaidLinkButton({ linkToken, onSuccess }) {
  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess,
  })

  return (
    <Button
      variant="primary"
      size="xl"
      className="w-full glow-cyan"
      disabled={!ready}
      onClick={open}
    >
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
      Connect Bank Account
    </Button>
  )
}

export default function Onboarding() {
  const navigate = useNavigate()
  const { user } = useUser()
  const { linkToken, loading, exchanging, error, createLinkToken, exchangePublicToken } = usePlaid()
  const [step, setStep] = useState('connect') // 'connect' | 'loading' | 'done'

  useEffect(() => { createLinkToken() }, [createLinkToken])

  const handleSuccess = async (publicToken) => {
    setStep('loading')
    try {
      await exchangePublicToken(publicToken)
      setStep('done')
      setTimeout(() => navigate('/dashboard'), 1800)
    } catch (err) {
      setStep('connect')
      toast.error('Failed to link bank account. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center px-4 hero-grid">
      {/* Background glow */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-cyan-400/5 blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex justify-center mb-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-400 flex items-center justify-center">
              <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="font-bold text-white text-lg">Schedule C</span>
          </div>
        </div>

        {/* Step: Loading / Done states */}
        {step === 'loading' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass rounded-2xl p-10 text-center"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center mb-6">
              <svg className="w-7 h-7 text-cyan-400 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Finding your write-offs…</h2>
            <p className="text-white/40 text-sm">Our AI is scanning and categorizing your transactions. This takes about 15 seconds.</p>
          </motion.div>
        )}

        {step === 'done' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass rounded-2xl p-10 text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.1 }}
              className="w-16 h-16 mx-auto rounded-2xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center mb-6"
            >
              <svg className="w-7 h-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </motion.div>
            <h2 className="text-xl font-bold text-white mb-2">Bank connected!</h2>
            <p className="text-white/40 text-sm">Taking you to your dashboard…</p>
          </motion.div>
        )}

        {step === 'connect' && (
          <div className="glass rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="px-8 pt-8 pb-6 border-b border-white/[0.06]">
              <h1 className="text-2xl font-black text-white mb-2">
                Connect your bank{user?.firstName ? `, ${user.firstName}` : ''}.
              </h1>
              <p className="text-white/40 text-sm leading-relaxed">
                Link your US bank account and our AI will instantly identify every business
                deduction on your Schedule C.
              </p>
            </div>

            {/* Trust items */}
            <div className="px-8 py-6 space-y-5 border-b border-white/[0.06]">
              {TRUST_ITEMS.map(({ icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-400/10 flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="text-xs text-white/35 leading-relaxed mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="px-8 py-6">
              {error && (
                <p className="text-red-400 text-xs text-center mb-4">{error}</p>
              )}

              {loading || !linkToken ? (
                <Button variant="primary" size="xl" className="w-full" loading>
                  Preparing secure connection…
                </Button>
              ) : (
                <PlaidLinkButton linkToken={linkToken} onSuccess={handleSuccess} />
              )}

              <p className="text-center text-xs text-white/20 mt-4">
                Powered by Plaid · Used by Venmo, Robinhood, and 7,000+ apps
              </p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
