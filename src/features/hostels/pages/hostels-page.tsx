import type * as React from "react"
import { BedDoubleIcon, PlusIcon, SearchXIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { PageContainer } from "@/components/layout/page-container"
import { IllustratedHeader } from "@/components/layout/illustrated-header"
import { EmptyState } from "@/components/shared/empty-state"
import { HostelCard } from "@/components/shared/hostel-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

import { useHostels } from "../hooks/use-hostels"

function HostelGridSkeleton() {
  return (
    <div role="status" aria-label="Loading hostels" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index}>
          <Skeleton className="aspect-video rounded-none" />
          <CardContent className="space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function AddHostelButton() {
  return (
    <Button asChild>
      <Link to="/hostels/new">
        <PlusIcon aria-hidden />
        Add hostel
      </Link>
    </Button>
  )
}

export function HostelsPage() {
  const query = useHostels()

  let content: React.ReactNode
  if (query.isPending) {
    content = <HostelGridSkeleton />
  } else if (query.isError) {
    content = (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load hostels"
        description="Check your connection and try again."
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  } else if (query.data.length === 0) {
    content = (
      <EmptyState
        icon={BedDoubleIcon}
        title="No hostels yet"
        description="Add your hostel to get a board guests can scan to find and start pools."
        action={<AddHostelButton />}
      />
    )
  } else {
    content = (
      <ul className="stagger-children grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {query.data.map((hostel) => (
          <li key={hostel.externalId}>
            <HostelCard
              name={hostel.hostelName}
              city={hostel.cityLocation}
              to={`/hostels/${hostel.externalId}`}
            />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <PageContainer className="section-stack">
      <IllustratedHeader
        scene="cabins"
        title="Hostels"
        description="Each hostel gets a board guests can scan to find rides and activities."
        actions={<AddHostelButton />}
      />
      <div aria-live="polite">{content}</div>
    </PageContainer>
  )
}
