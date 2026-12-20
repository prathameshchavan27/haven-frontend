import {
  ArrowRightIcon,
  BedDoubleIcon,
  CarIcon,
  CompassIcon,
  PlusIcon,
  RouteIcon,
  SearchXIcon,
  UserRoundPenIcon,
  type LucideIcon,
} from "lucide-react"
import { Link } from "react-router-dom"

import { PageContainer } from "@/components/layout/page-container"
import { Section } from "@/components/layout/section"
import { EmptyState } from "@/components/shared/empty-state"
import { ItineraryCard } from "@/components/shared/itinerary-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { useHostels } from "@/features/hostels/hooks/use-hostels"
import { useItineraries } from "@/features/itineraries/hooks/use-itineraries"
import { PoolGrid, PoolGridSkeleton } from "@/features/pools/components/pool-grid"
import { usePools } from "@/features/pools/hooks/use-pools"
import { CompleteProfilePrompt } from "@/features/profile/components/complete-profile-prompt"
import { getApiErrorMessage } from "@/lib/api-error"

import { HomeHero } from "../components/home-hero"
import { StatTile } from "../components/stat-tile"

const PREVIEW_COUNT = 3

interface QuickAction {
  label: string
  description: string
  to: string
  icon: LucideIcon
}

const quickActions: QuickAction[] = [
  {
    label: "New itinerary",
    description: "Plan your days stop by stop.",
    to: "/itineraries/new",
    icon: RouteIcon,
  },
  {
    label: "Start a pool",
    description: "Share a ride or a group activity.",
    to: "/pools/new",
    icon: CarIcon,
  },
  {
    label: "Add a hostel",
    description: "Get a QR board for your guests.",
    to: "/hostels/new",
    icon: BedDoubleIcon,
  },
  {
    label: "Your profile",
    description: "Hometown and travel style.",
    to: "/profile",
    icon: UserRoundPenIcon,
  },
]

function SeeAll({ to, label }: { to: string; label: string }) {
  return (
    <Button asChild variant="ghost" className="group/see">
      <Link to={to}>
        {label}
        <ArrowRightIcon
          aria-hidden
          className="transition-transform duration-300 group-hover/see:translate-x-1"
        />
      </Link>
    </Button>
  )
}

function QuickActions() {
  return (
    <nav aria-label="Quick actions">
      <ul className="stagger-children grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map(({ label, description, to, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="group/action flex h-full items-start gap-3 rounded-xl border border-dashed border-border bg-surface p-4 outline-none hover-lift hover:border-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="relative flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-accent-foreground">
                <Icon
                  aria-hidden
                  className="size-5 transition-all duration-300 group-hover/action:scale-0 group-hover/action:opacity-0"
                />
                <PlusIcon
                  aria-hidden
                  className="absolute size-5 scale-0 opacity-0 transition-all duration-300 group-hover/action:scale-100 group-hover/action:rotate-90 group-hover/action:opacity-100"
                />
              </span>
              <span className="min-w-0">
                <span className="block type-card-title">{label}</span>
                <span className="block type-supporting">{description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function OpenPools() {
  const query = usePools({ status: "OPEN", page: 0 })

  let content
  if (query.isPending) {
    content = <PoolGridSkeleton />
  } else if (query.isError) {
    content = (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load pools"
        description={getApiErrorMessage(query.error)}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  } else if (query.data.content.length === 0) {
    content = (
      <EmptyState
        icon={CarIcon}
        title="No open pools right now"
        description="Start one and travellers nearby can ask to join."
        action={
          <Button asChild>
            <Link to="/pools/new">
              <PlusIcon aria-hidden />
              Start a pool
            </Link>
          </Button>
        }
      />
    )
  } else {
    content = <PoolGrid pools={query.data.content.slice(0, PREVIEW_COUNT)} />
  }

  return (
    <Section
      title="Open pools"
      description="Rides and activities still taking travellers."
      action={<SeeAll to="/pools?status=OPEN" label="All pools" />}
    >
      <div aria-live="polite">{content}</div>
    </Section>
  )
}

function ItinerarySkeletons() {
  return (
    <div role="status" aria-label="Loading itineraries" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: PREVIEW_COUNT }, (_, index) => (
        <Card key={index} className="pt-0">
          <Skeleton className="aspect-video rounded-none" />
          <CardContent className="space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function ExploreItineraries({ userId }: { userId?: string }) {
  const query = useItineraries()

  let content
  if (query.isPending) {
    content = <ItinerarySkeletons />
  } else if (query.isError) {
    content = (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load itineraries"
        description={getApiErrorMessage(query.error)}
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  } else {
    // Other people's public trips first; fall back to your own.
    const others = query.data.filter((item) => item.creatorExternalId !== userId)
    const items = (others.length > 0 ? others : query.data).slice(0, PREVIEW_COUNT)
    content =
      items.length === 0 ? (
        <EmptyState
          icon={CompassIcon}
          title="No itineraries yet"
          description="Plan the first trip and share it with other travellers."
          action={
            <Button asChild>
              <Link to="/itineraries/new">
                <PlusIcon aria-hidden />
                New itinerary
              </Link>
            </Button>
          }
        />
      ) : (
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
    <Section
      title="Itineraries to explore"
      description="Trips from the Haven community. Copy one to make it yours."
      action={<SeeAll to="/itineraries" label="All itineraries" />}
    >
      <div aria-live="polite">{content}</div>
    </Section>
  )
}

/** A welcome, headline numbers and what's happening. Guests see community totals. */
export function HomePage() {
  const { user } = useAuth()
  const openPools = usePools({ status: "OPEN", page: 0 })
  const itineraries = useItineraries()
  // Signed in, this lists only the user's own hostels; for guests, all of them.
  const hostels = useHostels()

  const itineraryCount = user
    ? itineraries.data?.filter((item) => item.creatorExternalId === user.externalId).length
    : itineraries.data?.filter((item) => item.visibility === "PUBLIC").length

  return (
    <PageContainer className="section-stack">
      <HomeHero username={user?.username} />
      <CompleteProfilePrompt />

      <div className="stagger-children grid gap-4 sm:grid-cols-3">
        <StatTile
          label="Open pools"
          value={openPools.data?.totalElements}
          failed={openPools.isError}
          icon={CarIcon}
          to="/pools?status=OPEN"
        />
        <StatTile
          label={user ? "Your itineraries" : "Public itineraries"}
          value={itineraryCount}
          failed={itineraries.isError}
          icon={RouteIcon}
          to={user ? "/itineraries?tab=mine" : "/itineraries"}
        />
        <StatTile
          label={user ? "Your hostels" : "Hostels"}
          value={hostels.data?.length}
          failed={hostels.isError}
          icon={BedDoubleIcon}
          to="/hostels"
        />
      </div>

      <QuickActions />
      <OpenPools />
      <ExploreItineraries userId={user?.externalId} />
    </PageContainer>
  )
}
