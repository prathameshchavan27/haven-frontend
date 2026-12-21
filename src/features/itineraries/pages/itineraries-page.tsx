import type * as React from "react"
import { PlusIcon, RouteIcon, SearchXIcon } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"

import { PageContainer } from "@/components/layout/page-container"
import { IllustratedHeader } from "@/components/layout/illustrated-header"
import { EmptyState } from "@/components/shared/empty-state"
import { ItineraryCard } from "@/components/shared/itinerary-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { RegionSelect } from "@/features/masterdata/components/region-select"

import { PlacesPanel } from "../components/places-panel"
import { useItineraries } from "../hooks/use-itineraries"

type Tab = "explore" | "mine" | "places"

function CardGridSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading itineraries"
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="pt-0">
          <Skeleton className="aspect-video rounded-none" />
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function ItinerariesPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get("tab")
  // Guests have no itineraries of their own, so they get no "mine" tab.
  const tab: Tab =
    (tabParam === "mine" && user) || tabParam === "places" ? (tabParam as Tab) : "explore"
  const regionParam = Number(searchParams.get("region"))
  const region = Number.isInteger(regionParam) && regionParam > 0 ? regionParam : undefined

  const query = useItineraries(region, { enabled: tab !== "places" })
  const items = (query.data ?? []).filter((item) =>
    tab === "mine"
      ? item.creatorExternalId === user?.externalId
      : item.visibility === "PUBLIC"
  )

  function updateParams(next: { tab?: Tab; region?: number | undefined }) {
    setSearchParams(
      (params) => {
        const merged = new URLSearchParams(params)
        if ("tab" in next) {
          if (next.tab && next.tab !== "explore") merged.set("tab", next.tab)
          else merged.delete("tab")
        }
        if ("region" in next) {
          if (next.region) merged.set("region", String(next.region))
          else merged.delete("region")
        }
        return merged
      },
      { replace: true }
    )
  }

  const newButton = (
    <Button asChild>
      <Link to="/itineraries/new">
        <PlusIcon aria-hidden />
        New itinerary
      </Link>
    </Button>
  )

  let content: React.ReactNode
  if (tab === "places") {
    // Keyed so the search box resets when the region changes.
    content = <PlacesPanel key={region ?? "none"} region={region} />
  } else if (query.isPending) {
    content = <CardGridSkeleton />
  } else if (query.isError) {
    content = (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load itineraries"
        description="Check your connection and try again."
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  } else if (items.length === 0) {
    content =
      tab === "mine" ? (
        <EmptyState
          icon={RouteIcon}
          title={region ? "None of your itineraries are in this region" : "You haven't planned a trip yet"}
          description="Start an itinerary, or copy a public one and make it yours."
          action={newButton}
        />
      ) : (
        <EmptyState
          icon={RouteIcon}
          title={region ? "No public itineraries for this region yet" : "No public itineraries yet"}
          description="Be the first to share one with other travellers."
          action={newButton}
        />
      )
  } else {
    content = (
      <ul className="stagger-children grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.itineraryExternalId}>
            <ItineraryCard
              title={item.title}
              description={item.description ?? undefined}
              isPrivate={item.visibility === "PRIVATE"}
              to={`/itineraries/${item.itineraryExternalId}`}
            />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <PageContainer className="section-stack">
      <IllustratedHeader
        scene="trails"
        title="Itineraries"
        description="Day-by-day trip plans from the Haven community. Copy one to make it your own."
        actions={newButton}
      />

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <Tabs
          value={tab}
          onValueChange={(value) => updateParams({ tab: value as Tab })}
          className="md:w-auto"
        >
          <TabsList aria-label="What to browse">
            <TabsTrigger value="explore">Explore</TabsTrigger>
            {user && <TabsTrigger value="mine">My itineraries</TabsTrigger>}
            <TabsTrigger value="places">Places</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="md:w-64">
          <RegionSelect
            aria-label={tab === "places" ? "Region" : "Filter by region"}
            value={region}
            onChange={(stateId) => updateParams({ region: stateId })}
            noneLabel={tab === "places" ? "Choose a region" : "All regions"}
          />
        </div>
      </div>

      <div aria-live="polite" aria-busy={tab !== "places" && query.isPending}>
        {content}
      </div>
    </PageContainer>
  )
}
