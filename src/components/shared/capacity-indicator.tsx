import { cn } from "@/lib/utils"

interface CapacityIndicatorProps {
  filled: number
  capacity: number
  className?: string
}

export function CapacityIndicator({
  filled,
  capacity,
  className,
}: CapacityIndicatorProps) {
  const total = Math.max(capacity, 0)
  const taken = Math.min(Math.max(filled, 0), total)
  const left = total - taken
  const summary = `${taken} of ${total} seats filled`

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{summary}</span>
        <span className="font-medium">{left === 0 ? "Full" : `${left} left`}</span>
      </div>
      <div
        role="meter"
        aria-label="Seats filled"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={taken}
        aria-valuetext={summary}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full animate-grow-x rounded-full bg-primary transition-[width] duration-700 ease-out"
          style={{ width: `${total ? (taken / total) * 100 : 0}%` }}
        />
      </div>
    </div>
  )
}
