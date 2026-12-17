import * as React from "react"

import { cn } from "@/lib/utils"

interface SectionProps {
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}

/** A titled page section. Wrap sibling sections in `section-stack`. */
export function Section({
  title,
  description,
  action,
  children,
  className,
}: SectionProps) {
  const titleId = React.useId()

  return (
    <section aria-labelledby={titleId} className={cn("animate-fade-up space-y-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 id={titleId} className="type-section-title">
            {title}
          </h2>
          {description && <p className="type-supporting">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
