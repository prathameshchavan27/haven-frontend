import * as React from "react"
import { CarIcon, ClockIcon, MapPinIcon, TicketIcon, UserRoundIcon } from "lucide-react"

import { CapacityIndicator } from "@/components/shared/capacity-indicator"
import { CardLink } from "@/components/shared/card-link"
import { cardLinkContainer } from "@/components/shared/card-link-container"
import { IconText } from "@/components/shared/icon-text"
import { MemberAvatars, type Member } from "@/components/shared/member-avatars"
import { StatusBadge, type TravelStatus } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

const poolKinds = {
  transport: { label: "Shared ride", icon: CarIcon },
  activity: { label: "Group activity", icon: TicketIcon },
}

interface PoolCardProps {
  kind: keyof typeof poolKinds
  title: string
  status: TravelStatus
  filledSeats: number
  capacity: number
  /** Formatted for display, e.g. "Sat 14 Mar, 9:00". */
  time?: string
  location?: string
  /** Formatted for display, including the currency. */
  price?: string
  members?: Member[]
  /** The organiser's name, when it's known. */
  ownerName?: string
  to?: string
  actions?: React.ReactNode
  className?: string
}

export function PoolCard({
  kind,
  title,
  status,
  filledSeats,
  capacity,
  time,
  location,
  price,
  members = [],
  ownerName,
  to,
  actions,
  className,
}: PoolCardProps) {
  const { label, icon: KindIcon } = poolKinds[kind]

  return (
    <Card className={cn(cardLinkContainer, className)}>
      <CardHeader>
        <CardDescription className="flex flex-wrap items-center gap-2">
          <KindIcon aria-hidden className="size-4 shrink-0" />
          {label}
          {ownerName && (
            <Badge variant="accent" className="max-w-40">
              <UserRoundIcon aria-hidden />
              <span className="sr-only">Organised by</span>
              <span className="truncate">{ownerName}</span>
            </Badge>
          )}
        </CardDescription>
        <CardTitle>
          <h3>
            <CardLink to={to}>{title}</CardLink>
          </h3>
        </CardTitle>
        <CardAction>
          <StatusBadge status={status} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        {(time || location) && (
          <div className="space-y-1">
            {time && <IconText icon={ClockIcon}>{time}</IconText>}
            {location && <IconText icon={MapPinIcon}>{location}</IconText>}
          </div>
        )}
        <CapacityIndicator filled={filledSeats} capacity={capacity} />
        {(members.length > 0 || price) && (
          <div className="flex items-center justify-between gap-3">
            <MemberAvatars members={members} />
            {price && (
              <span className="ml-auto text-base font-semibold">{price}</span>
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
