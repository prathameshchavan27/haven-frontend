import type { LucideIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { useCountUp } from "../hooks/use-count-up"

interface StatTileProps {
  label: string
  value: number | undefined
  icon: LucideIcon
  to: string
  /** Shown instead of the number when the count couldn't be loaded. */
  failed?: boolean
  className?: string
}

/** A headline number that counts up when it arrives. */
export function StatTile({ label, value, icon: Icon, to, failed, className }: StatTileProps) {
  const shown = useCountUp(value)

  return (
    <Link
      to={to}
      className={cn(
        "group/stat flex items-center gap-4 rounded-xl border border-border bg-surface p-5 shadow-xs outline-none hover-lift focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary-subtle text-primary transition-transform duration-300 ease-out group-hover/stat:scale-110 group-hover/stat:-rotate-6">
        <Icon aria-hidden className="size-6" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-muted-foreground">{label}</span>
        {failed ? (
          <span className="block text-2xl font-semibold text-muted-foreground">–</span>
        ) : value === undefined ? (
          <Skeleton className="mt-1 h-7 w-12" />
        ) : (
          <span className="block text-2xl font-semibold tabular-nums">{shown}</span>
        )}
      </span>
    </Link>
  )
}
