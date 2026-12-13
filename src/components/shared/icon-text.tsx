import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface IconTextProps {
  icon: LucideIcon
  children: React.ReactNode
  className?: string
}

/** A line of supporting text with a leading icon. */
export function IconText({ icon: Icon, children, className }: IconTextProps) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 text-sm text-muted-foreground",
        className
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  )
}
