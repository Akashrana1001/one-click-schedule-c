import { useState, useEffect, useRef } from 'react'

export default function useCounter(target, duration = 1400, start = 0) {
  const [count, setCount] = useState(start)
  const rafRef = useRef(null)

  useEffect(() => {
    if (target === null || target === undefined) return
    const startTime = performance.now()
    const startVal = start

    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)

    const tick = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = easeOutCubic(progress)
      setCount(Math.round(startVal + (target - startVal) * eased))
      if (progress < 1) rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration, start])

  return count
}
