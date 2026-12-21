import {
  ArrowLeftIcon,
  FlagIcon,
  BedDoubleIcon,
  CarIcon,
  ClockIcon,
  InfoIcon,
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
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { useHostel } from "@/features/hostels/hooks/use-hostels"
import { getApiErrorMessage } from "@/lib/api-error"

import { JoinPoolPanel } from "../components/join-pool-panel"
import {
  formatDeparture,
  getHostelLabel,
  getPoolDestination,
  getPoolTitle,
  isPastDeparture,
  typeLabels,
  vehicleLabels,
} from "../format"
import { isPoolNotFound, usePool } from "../hooks/use-pools"
import type { PoolStatus } from "../types"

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

  const departure = formatDeparture(pool.details?.departureTime)
  const destination = getPoolDestination(pool)
  const hostelLabel = getHostelLabel(hostel.data)
  const items: HostelInfoItem[] = [
    ...(departure ? [{ icon: ClockIcon, label: "Departure", value: departure }] : []),
    ...(pool.details?.customPickupLocation
      ? [{ icon: MapPinIcon, label: "Pickup", value: pool.details.customPickupLocation }]
      : []),
    ...(destination ? [{ icon: FlagIcon, label: "Destination", value: destination }] : []),
    ...(pool.details?.vehicleCategory
      ? [{ icon: CarIcon, label: "Vehicle", value: vehicleLabels[pool.details.vehicleCategory] }]
      : []),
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
                The departure time has passed, but the organiser hasn't marked this ride as departed.
              </AlertDescription>
            </Alert>
          )}
          {pool.type === "ACTIVITY" && (
            <Alert variant="info">
              <InfoIcon aria-hidden />
              <AlertDescription>
                Details for group activities aren't available yet.
              </AlertDescription>
            </Alert>
          )}
          <HostelInfo title="Trip details" items={items} />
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
