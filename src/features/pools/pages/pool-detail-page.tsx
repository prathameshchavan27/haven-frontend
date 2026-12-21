import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  FlagIcon,
  HourglassIcon,
  IndianRupeeIcon,
  BedDoubleIcon,
  CarIcon,
  ClockIcon,
  MapPinIcon,
  SearchXIcon,
  TicketIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { CapacityIndicator } from "@/components/shared/capacity-indicator"
import { EmptyState } from "@/components/shared/empty-state"
import { HostelInfo, type HostelInfoItem } from "@/components/shared/hostel-info"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { useHostel } from "@/features/hostels/hooks/use-hostels"
import { getApiErrorMessage } from "@/lib/api-error"

import { JoinPoolPanel } from "../components/join-pool-panel"
import {
  formatDeparture,
  formatDuration,
  formatPricePerPerson,
  getHostelLabel,
  getPoolDestination,
  getPoolTime,
  getPoolTitle,
  isPastDeparture,
  typeLabels,
  vehicleLabels,
} from "../format"
import { isPoolNotFound, usePool } from "../hooks/use-pools"
import type { Pool, PoolStatus } from "../types"

function BackLink() {
  return (
    <Link
      to="/pools"
      className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeftIcon aria-hidden className="size-4" />
      All pools
    </Link>
  )
}

/** The rows of the details card that depend on the kind of pool. */
function getDetailItems(pool: Pool): HostelInfoItem[] {
  const time = formatDeparture(getPoolTime(pool))
  const place = getPoolDestination(pool)

  if (pool.type === "TRANSPORT") {
    const details = pool.details
    return [
      ...(time ? [{ icon: ClockIcon, label: "Departure", value: time }] : []),
      ...(details?.customPickupLocation
        ? [{ icon: MapPinIcon, label: "Pickup", value: details.customPickupLocation }]
        : []),
      ...(place ? [{ icon: FlagIcon, label: "Destination", value: place }] : []),
      ...(details?.vehicleCategory
        ? [{ icon: CarIcon, label: "Vehicle", value: vehicleLabels[details.vehicleCategory] }]
        : []),
    ]
  }

  const details = pool.details
  const duration = formatDuration(details?.durationMinutes)
  const price = formatPricePerPerson(details?.pricePerPerson)
  // The activity's name already says where it is when it came from the stop.
  const showPlace = place && place !== details?.activityName?.trim()
  return [
    ...(time ? [{ icon: ClockIcon, label: "Starts", value: time }] : []),
    ...(duration ? [{ icon: HourglassIcon, label: "Duration", value: duration }] : []),
    ...(details?.meetingPoint
      ? [{ icon: MapPinIcon, label: "Meeting point", value: details.meetingPoint }]
      : []),
    ...(showPlace ? [{ icon: FlagIcon, label: "Place", value: place }] : []),
    ...(price ? [{ icon: IndianRupeeIcon, label: "Price", value: price }] : []),
  ]
}

/** Only links that are plainly web links, even though the backend checks too. */
function safeBookingUrl(value: string | null | undefined) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined
  } catch {
    return undefined
  }
}

/** The organiser's description and booking link, when there are any. */
function ActivityAbout({ pool }: { pool: Extract<Pool, { type: "ACTIVITY" }> }) {
  const description = pool.details?.description?.trim()
  const bookingUrl = safeBookingUrl(pool.details?.bookingUrl)
  if (!description && !bookingUrl) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>About this activity</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {description && <p className="text-sm whitespace-pre-line">{description}</p>}
        {bookingUrl && (
          <div className="space-y-2">
            <Button asChild variant="outline">
              <a href={bookingUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLinkIcon aria-hidden />
                Booking details
              </a>
            </Button>
            <p className="text-xs text-muted-foreground">
              Opens {new URL(bookingUrl).hostname}. Haven doesn't handle payments.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function PoolDetailPage() {
  const { poolId = "" } = useParams()
  const { user } = useAuth()
  const query = usePool(poolId)
  const pool = query.data
  const hostel = useHostel(pool?.hostelHubId)

  if (query.isPending) {
    return (
      <PageContainer className="space-y-6">
        <BackLink />
        <div role="status" aria-label="Loading pool" className="space-y-6">
          <Skeleton className="h-9 w-2/3 max-w-md" />
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        </div>
      </PageContainer>
    )
  }

  if (query.isError || !pool) {
    const notFound = isPoolNotFound(query.error)
    return (
      <PageContainer className="space-y-6">
        <BackLink />
        <EmptyState
          icon={SearchXIcon}
          title={notFound ? "We couldn't find that pool" : "We couldn't load this pool"}
          description={
            notFound
              ? "It may have been removed, or the link is wrong."
              : getApiErrorMessage(query.error)
          }
          action={
            notFound ? (
              <Button asChild variant="outline">
                <Link to="/pools">Browse pools</Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={() => query.refetch()}>
                Try again
              </Button>
            )
          }
        />
      </PageContainer>
    )
  }

  const hostelLabel = getHostelLabel(hostel.data)
  const items: HostelInfoItem[] = [
    ...getDetailItems(pool),
    ...(pool.hostelHubId
      ? [{ icon: BedDoubleIcon, label: "Hostel", value: hostelLabel ?? (hostel.isError ? "Unavailable" : "Loading…") }]
      : []),
    { icon: UsersIcon, label: "Seats", value: `${pool.capacity} in total` },
  ]

  return (
    <PageContainer className="section-stack">
      <BackLink />

      <PageHeader
        title={getPoolTitle(pool)}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {pool.type === "TRANSPORT" ? (
              <CarIcon aria-hidden className="size-4" />
            ) : (
              <TicketIcon aria-hidden className="size-4" />
            )}
            {typeLabels[pool.type]}
            {hostelLabel && <span>· from {hostelLabel}</span>}
          </span>
        }
        actions={
          <>
            {/* The API only gives the organiser's id, so only your own name is known. */}
            {user && pool.ownerId === user.externalId && (
              <Badge variant="accent" className="max-w-48">
                <UserRoundIcon aria-hidden />
                <span className="sr-only">Organised by</span>
                <span className="truncate">{user.username}</span>
              </Badge>
            )}
            <StatusBadge status={pool.status.toLowerCase() as Lowercase<PoolStatus>} />
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {isPastDeparture(pool) && (
            <Alert variant="warning">
              <ClockIcon aria-hidden />
              <AlertDescription>
                {pool.type === "TRANSPORT"
                  ? "The departure time has passed, but the organiser hasn't marked this ride as departed."
                  : "The start time has passed, but the organiser hasn't marked this activity as done."}
              </AlertDescription>
            </Alert>
          )}
          <HostelInfo
            title={pool.type === "TRANSPORT" ? "Trip details" : "Activity details"}
            items={items}
          />
          {pool.type === "ACTIVITY" && <ActivityAbout pool={pool} />}
          <Card>
            <CardContent>
              <CapacityIndicator filled={pool.filledSeats} capacity={pool.capacity} />
            </CardContent>
          </Card>
        </div>
        <JoinPoolPanel key={user?.externalId} pool={pool} />
      </div>
    </PageContainer>
  )
}
