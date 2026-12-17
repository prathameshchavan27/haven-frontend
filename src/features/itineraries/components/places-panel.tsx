import * as React from "react"
import { MapPinnedIcon, SearchIcon, SearchXIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useRegions } from "@/features/masterdata/hooks/use-regions"
import { getApiErrorMessage } from "@/lib/api-error"

import { usePlaces } from "../hooks/use-itineraries"
import { PlaceCard } from "./place-card"

function PlacesSkeleton() {
  return (
    <div role="status" aria-label="Loading places" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} size="sm">
          <CardContent className="flex gap-3">
            <Skeleton className="size-10 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/** Places travellers have added as stops in the selected region. */
export function PlacesPanel({ region }: { region: number | undefined }) {
  const query = usePlaces(region)
  const { groups } = useRegions()
  const [search, setSearch] = React.useState("")
  const searchId = React.useId()

  const regionName = groups
    .flatMap((group) => group.states)
    .find((state) => state.id === region)?.name

  if (region === undefined) {
    return (
      <EmptyState
        icon={MapPinnedIcon}
        title="Pick a region to explore places"
        description="See the stops travellers have planned there, with times, tips and map links."
      />
    )
  }

  if (query.isPending) return <PlacesSkeleton />

  if (query.isError) {
    return (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load places"
        description={getApiErrorMessage(query.error, "Something went wrong. Please try again.")}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  }

  const places = query.data
  if (places.length === 0) {
    return (
      <EmptyState
        icon={MapPinnedIcon}
        title={`No places in ${regionName ?? "this region"} yet`}
        description="Places appear here when travellers add stops to itineraries set in this region."
      />
    )
  }

  const term = search.trim().toLocaleLowerCase()
  const shown = term
    ? places.filter((place) =>
        `${place.name} ${place.notes}`.toLocaleLowerCase().includes(term)
      )
    : places

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {term
            ? `${shown.length} of ${places.length} places`
            : `${places.length} ${places.length === 1 ? "place" : "places"}`}
          {regionName && ` in ${regionName}`}
        </p>
        <div className="relative sm:w-72">
          <label htmlFor={searchId} className="sr-only">
            Search places
          </label>
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={searchId}
            type="search"
            placeholder="Search places"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={SearchXIcon}
          title={`No places match “${search.trim()}”`}
          action={
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <ul className="stagger-children grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((place) => (
            <li key={place.key}>
              <PlaceCard place={place} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
