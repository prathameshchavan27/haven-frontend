import { PoolCard } from "@/components/shared/pool-card"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { useHostelMap } from "@/features/hostels/hooks/use-hostels"

import {
  formatDeparture,
  formatPrice,
  getHostelLabel,
  getPoolTime,
  getPoolTitle,
  isPastDeparture,
} from "../format"
import type { Pool, PoolStatus } from "../types"

interface PoolGridProps {
  pools: Pool[]
  /** Hide the hostel line, e.g. on a hostel's own page. */
  showHostel?: boolean
  /** Dims the grid while the next page loads. */
  busy?: boolean
}

export function PoolGridSkeleton() {
  return (
    <div role="status" aria-label="Loading pools" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index}>
          <CardHeader className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-2/3" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-2 w-full rounded-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function PoolGrid({ pools, showHostel = true, busy = false }: PoolGridProps) {
  const { user } = useAuth()
  const hostels = useHostelMap(showHostel ? pools.map((pool) => pool.hostelHubId) : [])

  return (
    <ul
      className="stagger-children grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 aria-busy:opacity-60"
      aria-busy={busy}
    >
      {pools.map((pool) => {
        const departure = formatDeparture(getPoolTime(pool))
        return (
          <li key={pool.externalId}>
            <PoolCard
              kind={pool.type === "TRANSPORT" ? "transport" : "activity"}
              title={getPoolTitle(pool)}
              status={pool.status.toLowerCase() as Lowercase<PoolStatus>}
              price={pool.type === "ACTIVITY" ? formatPrice(pool.details?.pricePerPerson) : undefined}
              filledSeats={pool.filledSeats}
              capacity={pool.capacity}
              time={
                departure &&
                (isPastDeparture(pool) ? `${departure} · time has passed` : departure)
              }
              location={
                showHostel ? getHostelLabel(hostels.get(pool.hostelHubId ?? "")) : undefined
              }
              ownerName={
                // The API only gives the organiser's id, so only your own name is known.
                user && pool.ownerId === user.externalId ? user.username : undefined
              }
              to={`/pools/${pool.externalId}`}
            />
          </li>
        )
      })}
    </ul>
  )
}
