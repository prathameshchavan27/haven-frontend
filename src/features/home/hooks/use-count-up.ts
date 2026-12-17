import * as React from "react"

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * Counts from the last shown value up (or down) to `target` with an ease-out
 * curve. Jumps straight to the value for people who ask for reduced motion.
 */
export function useCountUp(target: number | undefined, duration = 900) {
  const [value, setValue] = React.useState(0)
  const fromRef = React.useRef(0)

  React.useEffect(() => {
    if (target === undefined) return
    const from = fromRef.current
    if (prefersReducedMotion() || from === target) {
      fromRef.current = target
      setValue(target)
      return
    }

    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = Math.round(from + (target - from) * eased)
      setValue(next)
      fromRef.current = next
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}
