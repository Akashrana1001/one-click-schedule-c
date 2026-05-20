export default function LoadingSpinner({ size = 'md', color = 'cyan' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }
  const colors = { cyan: 'border-cyan-400', emerald: 'border-emerald-400', white: 'border-white' }

  return (
    <div
      className={`
        ${sizes[size]} rounded-full border-2 border-transparent animate-spin
        ${colors[color]}
        [border-top-color:transparent]
      `}
      style={{ borderTopColor: 'transparent' }}
    />
  )
}

export function PageLoader() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-white/30 text-sm">Loading...</p>
      </div>
    </div>
  )
}
