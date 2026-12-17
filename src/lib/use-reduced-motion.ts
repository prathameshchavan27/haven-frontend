import * as React from "react"

const QUERY = "(prefers-reduced-motion: reduce)"

/**
 * True when the person has asked for less motion. CSS animations already
 * respect this; use the hook for SVG <animateMotion>, which CSS can't stop.
 */
export function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(QUERY)
      query?.addEventListener("change", onChange)
      return () => query?.removeEventListener("change", onChange)
    },
    () => window.matchMedia?.(QUERY).matches ?? false,
    () => false
  )
}
