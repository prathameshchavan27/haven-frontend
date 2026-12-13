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

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}
