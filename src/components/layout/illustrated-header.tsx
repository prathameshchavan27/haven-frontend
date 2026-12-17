import * as React from "react"

import { PageScene, type SceneName } from "@/components/illustrations/page-scenes"
import { cn } from "@/lib/utils"

interface IllustratedHeaderProps {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  scene: SceneName
  className?: string
}

/**
 * A page header drawn over an illustrated scene. Same props as `PageHeader`
 * plus the scene; the scene sits on the right and fades out behind the text.
 */
export function IllustratedHeader({
  title,
  description,
  actions,
  scene,
  className,
}: IllustratedHeaderProps) {
  return (
    <header
      className={cn(
        "relative isolate animate-scale-in overflow-hidden rounded-2xl border border-border bg-background shadow-sm",
        className
      )}
    >
      <PageScene scene={scene} className="absolute inset-0 -z-20 size-full" />
      {/* Keeps the title readable where it overlaps the scene. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/80 to-background/20 sm:from-15% sm:via-background/60 sm:via-40% sm:to-transparent sm:to-65%"
      />

      <div className="flex min-h-48 flex-col justify-between gap-6 px-6 py-7 sm:min-h-56 sm:px-8 sm:py-9 lg:min-h-60">
        <div className="max-w-md min-w-0 space-y-2">
          <h1 className="animate-fade-up type-page-title">{title}</h1>
          {description && (
            <div className="animate-fade-up type-body text-muted-foreground [--stagger-index:1]">
              {description}
            </div>
          )}
        </div>
        {actions && (
          <div className="flex animate-fade-up flex-wrap items-center gap-3 [--stagger-index:2]">
            {actions}
          </div>
        )}
      </div>
    </header>
  )
}
