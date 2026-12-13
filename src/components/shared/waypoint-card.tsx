import * as React from "react"
import { ClockIcon, ExternalLinkIcon } from "lucide-react"

import { IconText } from "@/components/shared/icon-text"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface WaypointCardProps {
  /** Position in the day, shown on the timeline. */
  position: number
  name: string
  timeWindow?: string
  notes?: React.ReactNode
  mapUrl?: string
  actions?: React.ReactNode
  /** A compact control beside the name, such as an overflow menu. */
  menu?: React.ReactNode
  className?: string
}

/** A timeline stop. Renders an `<li>`, so use it inside `ItineraryDay`. */
export function WaypointCard({
  position,
  name,
  timeWindow,
  notes,
  mapUrl,
  actions,
  menu,
  className,
}: WaypointCardProps) {
  return (
    <li className={cn("group/waypoint relative flex gap-3 sm:gap-4", className)}>
      <div aria-hidden className="flex flex-col items-center">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
          {position}
        </span>
        <span className="w-px flex-1 bg-secondary group-last/waypoint:hidden" />
      </div>
      <Card size="sm" className="mb-4 min-w-0 flex-1 group-last/waypoint:mb-0">
        <CardContent className="space-y-2">
          <div className="flex items-start gap-2">
            <CardTitle className="flex-1 self-center">
              <h4 className="break-words">{name}</h4>
            </CardTitle>
            {menu && <div className="-my-2 -mr-2 shrink-0">{menu}</div>}
          </div>
          {timeWindow && <IconText icon={ClockIcon}>{timeWindow}</IconText>}
          {notes && <div className="text-sm break-words">{notes}</div>}
          {(mapUrl || actions) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {mapUrl && (
                <Button asChild variant="outline">
                  <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                    View map
                    <span className="sr-only">
                      for {name} (opens in a new tab)
                    </span>
                    <ExternalLinkIcon aria-hidden />
                  </a>
                </Button>
              )}
              {actions}
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  )
}
