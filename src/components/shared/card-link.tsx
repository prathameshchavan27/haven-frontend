import * as React from "react"
import { Link } from "react-router-dom"

interface CardLinkProps {
  to?: string
  children: React.ReactNode
}

/**
 * Makes a whole card clickable while keeping one link for assistive tech.
 * The card needs `cardLinkContainer`; other controls inside it need
 * `relative z-10` to stay clickable.
 */
export function CardLink({ to, children }: CardLinkProps) {
  if (!to) return children

  return (
    <Link
      to={to}
      data-card-link=""
      className="outline-none after:absolute after:inset-0"
    >
      {children}
    </Link>
  )
}
