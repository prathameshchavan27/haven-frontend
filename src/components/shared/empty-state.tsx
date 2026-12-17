import * as React from "react"
import { CompassIcon, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface EmptyStateProps {
  title: string
  description?: React.ReactNode
  icon?: LucideIcon
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  title,
  description,
  icon: Icon = CompassIcon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex animate-fade-up flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center",
        className
      )}
    >
      <div className="flex size-12 animate-float items-center justify-center rounded-full bg-secondary-subtle text-primary">
        <Icon aria-hidden className="size-6" />
      </div>
      <p className="mt-4 type-card-title">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm type-supporting">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
