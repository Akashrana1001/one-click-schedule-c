import { SignUp as ClerkSignUp } from '@clerk/clerk-react'

export default function SignUp() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-4 hero-grid">
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-cyan-400/5 blur-[100px] pointer-events-none" />
      <ClerkSignUp
        routing="path"
        path="/sign-up"
        afterSignUpUrl="/onboarding"
        appearance={{
          layout: { logoPlacement: 'none' },
          elements: {
            rootBox: 'relative z-10',
            card: 'bg-[#111111] border border-white/[0.08] shadow-2xl shadow-black/50 rounded-2xl',
            headerTitle: 'text-white font-bold',
            headerSubtitle: 'text-white/40',
            formFieldLabel: 'text-white/60 text-xs',
            formFieldInput: 'bg-white/5 border-white/10 text-white rounded-xl focus:border-cyan-400/40',
            formButtonPrimary: 'bg-cyan-400 hover:bg-cyan-300 text-black font-semibold rounded-xl',
            footerActionLink: 'text-cyan-400 hover:text-cyan-300',
            identityPreviewText: 'text-white/60',
            identityPreviewEditButtonIcon: 'text-white/40',
            dividerLine: 'bg-white/[0.06]',
            dividerText: 'text-white/30',
            socialButtonsBlockButton: 'bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-xl',
            socialButtonsBlockButtonText: 'text-white',
          },
          variables: {
            colorBackground: '#111111',
            colorText: '#ffffff',
            colorPrimary: '#22d3ee',
            colorDanger: '#f87171',
            colorNeutral: '#ffffff',
            fontFamily: 'Inter, system-ui, sans-serif',
            borderRadius: '12px',
          },
        }}
      />
    </div>
  )
}
