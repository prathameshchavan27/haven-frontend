import * as React from "react"

import { Badge } from "@/components/ui/badge"

const statuses = {
  // Pools
  open: { label: "Open", variant: "success" },
  locked: { label: "Locked", variant: "warning" },
  departed: { label: "Departed", variant: "info" },
  canceled: { label: "Canceled", variant: "neutral" },
  // Join requests
  pending: { label: "Pending", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "success" },
  rejected: { label: "Declined", variant: "destructive" },
  // The API spells the member status CANCELLED and the pool status CANCELED.
  cancelled: { label: "Canceled", variant: "neutral" },
} as const satisfies Record<
  string,
  { label: string; variant: React.ComponentProps<typeof Badge>["variant"] }
>

export type TravelStatus = keyof typeof statuses

interface StatusBadgeProps {
  status: TravelStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { label, variant } = statuses[status]
  // A pulsing dot marks states that are still live.
  const live = status === "open" || status === "pending"

  return (
    <Badge variant={variant} className={className}>
      {live && (
        <span aria-hidden className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
      )}
      {label}
    </Badge>
  )
}
