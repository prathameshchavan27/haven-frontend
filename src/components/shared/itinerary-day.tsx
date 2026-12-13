import * as React from "react"

import { cn } from "@/lib/utils"

interface ItineraryDayProps {
  dayNumber: number
  title?: string
  actions?: React.ReactNode
  /** `WaypointCard` items, in order. */
  children?: React.ReactNode
  /** Shown instead of the timeline when there are no waypoints. */
  emptyMessage?: string
  className?: string
}

export function ItineraryDay({
  dayNumber,
  title,
  actions,
  children,
  emptyMessage = "Nothing planned yet.",
  className,
}: ItineraryDayProps) {
  const titleId = React.useId()
  const hasWaypoints = React.Children.toArray(children).length > 0

  return (
    <section aria-labelledby={titleId} className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={titleId} className="type-section-title">
          <span className="text-primary">Day {dayNumber}</span>
          {title && <span>: {title}</span>}
        </h3>
        {actions}
      </div>
      {hasWaypoints ? (
        <ol>{children}</ol>
      ) : (
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      )}
    </section>
  )
}
