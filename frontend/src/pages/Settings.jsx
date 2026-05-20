import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useUser } from '@clerk/clerk-react'
import { motion } from 'framer-motion'
import Layout from '../components/layout/Layout'
import GlassCard from '../components/ui/GlassCard'
import Button from '../components/ui/Button'
import api from '../lib/api'
import { useProfile } from '../hooks/useProfile'
import { toast } from 'react-hot-toast'

function SectionHeader({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {description && <p className="text-xs text-white/35 mt-0.5">{description}</p>}
    </div>
  )
}

function DangerAction({ title, description, buttonLabel, onClick, loading }) {
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-white/[0.06] last:border-0">
      <div>
        <p className="text-sm text-white font-medium">{title}</p>
        <p className="text-xs text-white/35 mt-0.5">{description}</p>
      </div>
      {confirming ? (
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
          <Button variant="danger" size="sm" loading={loading} onClick={() => { onClick(); setConfirming(false) }}>
            Confirm
          </Button>
        </div>
      ) : (
        <Button variant="danger" size="sm" className="shrink-0" onClick={() => setConfirming(true)}>
          {buttonLabel}
        </Button>
      )}
    </div>
  )
}

export default function Settings() {
  const { user } = useUser()
  const { profile, loading: profileLoading, refetch } = useProfile()
  const [searchParams, setSearchParams] = useSearchParams()
  
  const [disconnecting, setDisconnecting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [subscribing, setSubscribing] = useState(false)

  // Handle Stripe return URLs for smooth UX
  useEffect(() => {
    const success = searchParams.get('success')
    const canceled = searchParams.get('canceled')
    
    if (success) {
      toast.success('Payment successful! Your subscription is now active.')
      searchParams.delete('success')
      searchParams.delete('session_id')
      setSearchParams(searchParams, { replace: true })
      refetch() // Refresh profile to get the active status immediately
    } else if (canceled) {
      toast.error('Payment was canceled.')
      searchParams.delete('canceled')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams, refetch])

  const handleDisconnectBank = async () => {
    setDisconnecting(true)
    try {
      await api.delete('/api/plaid/disconnect')
      toast.success('Bank disconnected successfully')
      window.location.reload()
    } catch (err) {
      toast.error('Failed to disconnect bank')
      console.error(err)
    } finally {
      setDisconnecting(false)
    }
  }

  const handleSubscribe = async () => {
    setSubscribing(true)
    try {
      const { data } = await api.post('/api/stripe/create-checkout', {
        returnUrl: window.location.href
      })
      if (data.url) {
        window.location.href = data.url
      }
    } catch (err) {
      console.error(err)
      toast.error('Failed to start checkout')
    } finally {
      setSubscribing(false)
    }
  }

  const handleCancelSubscription = async () => {
    setCanceling(true)
    try {
      await api.delete('/api/stripe/subscription')
      toast.success('Subscription canceled')
      await refetch()
    } catch (err) {
      toast.error('Failed to cancel subscription')
      console.error(err)
    } finally {
      setCanceling(false)
    }
  }

  const handleDeleteAccount = async () => {
    setDeleting(true)
    try {
      await api.delete('/api/users/me')
      await user?.delete()
      toast.success('Account deleted')
    } catch (err) {
      toast.error('Failed to delete account')
      console.error(err)
    } finally {
      setDeleting(false)
    }
  }

  const isSubscribed = profile?.subscriptionStatus === 'active' || profile?.subscriptionStatus === 'trialing'

  return (
    <Layout title="Settings" subtitle="Manage your account and subscription">
      <div className="max-w-2xl space-y-6">
        {/* Profile */}
        <GlassCard animate delay={0} className="p-6">
          <SectionHeader title="Profile" />
          <div className="flex items-center gap-4">
            {user?.imageUrl && (
              <img src={user.imageUrl} alt="" className="w-12 h-12 rounded-xl" />
            )}
            <div>
              <p className="text-white font-medium">{user?.fullName || 'Your Name'}</p>
              <p className="text-white/40 text-sm">{user?.primaryEmailAddress?.emailAddress}</p>
            </div>
          </div>
        </GlassCard>

        {/* Subscription */}
        <GlassCard animate delay={0.08} className="p-6">
          <SectionHeader title="Subscription" description="Manage your billing and plan" />

          {profileLoading ? (
            <div className="animate-pulse bg-white/5 h-16 rounded-xl mb-4" />
          ) : (
            <div className="flex items-center justify-between p-4 bg-white/[0.03] rounded-xl border border-white/[0.06] mb-4">
              <div>
                <p className="text-sm font-semibold text-white">One-Click Schedule C</p>
                <p className="text-xs text-white/40 mt-0.5">$15 / month · {isSubscribed ? 'Active' : 'Inactive'}</p>
              </div>
              
              {isSubscribed ? (
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-400/10 text-emerald-400 border border-emerald-400/20">
                  Active
                </span>
              ) : (
                <Button size="sm" onClick={handleSubscribe} loading={subscribing}>
                  Subscribe
                </Button>
              )}
            </div>
          )}

          <p className="text-xs text-white/30">
            {isSubscribed 
              ? "Your subscription renews monthly. You can cancel at any time and retain access until the end of your billing period."
              : "Subscribe to unlock unlimited AI categorization and CSV exports."}
          </p>
        </GlassCard>

        {/* Danger zone */}
        <GlassCard animate delay={0.16} className="p-6">
          <SectionHeader title="Danger Zone" description="These actions are irreversible. Please be certain." />

          <div>
            {isSubscribed && (
              <DangerAction
                title="Cancel subscription"
                description="You'll retain access until the end of your current billing period."
                buttonLabel="Cancel plan"
                onClick={handleCancelSubscription}
                loading={canceling}
              />
            )}
            <DangerAction
              title="Disconnect bank"
              description="Removes your Plaid connection and clears all synced transactions."
              buttonLabel="Disconnect"
              onClick={handleDisconnectBank}
              loading={disconnecting}
            />
            <DangerAction
              title="Delete account"
              description="Permanently deletes your account and all associated data (CCPA). This cannot be undone."
              buttonLabel="Delete account"
              onClick={handleDeleteAccount}
              loading={deleting}
            />
          </div>
        </GlassCard>

        {/* Legal */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center text-xs text-white/20 px-4"
        >
          This app provides tax estimates only and is not tax advice.
          One-Click Schedule C is not a licensed tax preparation service.
          Consult a CPA for your specific situation.
        </motion.p>
      </div>
    </Layout>
  )
}
