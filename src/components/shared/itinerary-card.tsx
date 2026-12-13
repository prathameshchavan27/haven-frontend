import * as React from "react"
import { CalendarDaysIcon, CopyIcon, LockIcon, RouteIcon } from "lucide-react"

import { CardLink } from "@/components/shared/card-link"
import { cardLinkContainer } from "@/components/shared/card-link-container"
import { IconText } from "@/components/shared/icon-text"
import { MediaFrame } from "@/components/shared/media-frame"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface ItineraryCardProps {
  title: string
  description?: string
  imageUrl?: string | null
  dayCount?: number
  cloneCount?: number
  isPrivate?: boolean
  to?: string
  actions?: React.ReactNode
  className?: string
}

export function ItineraryCard({
  title,
  description,
  imageUrl,
  dayCount,
  cloneCount,
  isPrivate = false,
  to,
  actions,
  className,
}: ItineraryCardProps) {
  return (
    <Card className={cn(cardLinkContainer, className)}>
      <MediaFrame src={imageUrl} placeholderIcon={RouteIcon}>
        {isPrivate && (
          <Badge variant="neutral">
            <LockIcon aria-hidden />
            Private
          </Badge>
        )}
      </MediaFrame>
      <CardContent className="flex-1 space-y-2">
        <CardTitle>
          <h3>
            <CardLink to={to}>{title}</CardLink>
          </h3>
        </CardTitle>
        {description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {description}
          </p>
        )}
        {(dayCount !== undefined || cloneCount !== undefined) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {dayCount !== undefined && (
              <IconText icon={CalendarDaysIcon}>
                {dayCount} {dayCount === 1 ? "day" : "days"}
              </IconText>
            )}
            {cloneCount !== undefined && (
              <IconText icon={CopyIcon}>
                {cloneCount} {cloneCount === 1 ? "copy" : "copies"}
              </IconText>
            )}
          </div>
        )}
      </CardContent>
      {actions && (
        <CardFooter className="relative z-10 flex-wrap gap-3">
          {actions}
        </CardFooter>
      )}
    </Card>
  )
}
