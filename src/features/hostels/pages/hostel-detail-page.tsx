import * as React from "react"
import { ArrowLeftIcon, CarIcon, MapPinIcon, PencilIcon, PlusIcon, SearchXIcon } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { toast } from "sonner"

import { PageContainer } from "@/components/layout/page-container"
import { IllustratedHeader } from "@/components/layout/illustrated-header"
import { Section } from "@/components/layout/section"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { PoolGrid, PoolGridSkeleton } from "@/features/pools/components/pool-grid"
import { getApiErrorMessage } from "@/lib/api-error"

import { BoardLinkCard } from "../components/board-link-card"
import { HostelForm } from "../components/hostel-form"
import { HostelStatusBadge } from "../components/hostel-status-badge"
import { sortPoolsForBoard } from "../format"
import {
  isHostelNotFound,
  useHostel,
  useHostelPools,
  useHostels,
  useUpdateHostel,
} from "../hooks/use-hostels"
import type { Hostel } from "../types"

function BackLink() {
  return (
    <Link
      to="/hostels"
      className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeftIcon aria-hidden className="size-4" />
      All hostels
    </Link>
  )
}

function EditHostelDialog({ hostel }: { hostel: Hostel }) {
  const [open, setOpen] = React.useState(false)
  const updateHostel = useUpdateHostel(hostel.externalId)

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <PencilIcon aria-hidden />
        Edit
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit hostel</DialogTitle>
            <DialogDescription>
              The board link stays the same, so printed QR codes keep working.
            </DialogDescription>
          </DialogHeader>
          <HostelForm
            defaultValues={{ hostelName: hostel.hostelName, cityLocation: hostel.cityLocation }}
            submitLabel="Save changes"
            submittingLabel="Saving…"
            onCancel={() => setOpen(false)}
            onSubmit={async (values) => {
              await updateHostel.mutateAsync(values)
              toast.success("Hostel updated.")
              setOpen(false)
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

function HostelPools({ hostelId }: { hostelId: string }) {
  const query = useHostelPools(hostelId)

  let content: React.ReactNode
  if (query.isPending) {
    content = <PoolGridSkeleton />
  } else if (query.isError) {
    content = (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't load this hostel's pools"
        description={getApiErrorMessage(query.error)}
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
        icon={CarIcon}
        title="No pools here yet"
        description="Start a shared ride or group activity for guests to join."
      />
    )
  } else {
    content = <PoolGrid pools={sortPoolsForBoard(query.data)} showHostel={false} />
  }

  return (
    <Section
      title="Pools"
      description="Open pools first, then the rest, newest first."
      action={
        <Button asChild variant="outline">
          <Link to={`/pools/new?hostel=${hostelId}`}>
            <PlusIcon aria-hidden />
            Create pool
          </Link>
        </Button>
      }
    >
      <div aria-live="polite">{content}</div>
    </Section>
  )
}

export function HostelDetailPage() {
  const { hostelId = "" } = useParams()
  const query = useHostel(hostelId)
  const hostel = query.data
  const { user } = useAuth()
  // Only the owner may edit; signed in, the hostels list holds just the
  // caller's own. Guests get every hostel, so they're never the owner.
  const ownHostels = useHostels({ enabled: Boolean(user) })
  const isOwner = Boolean(
    user && ownHostels.data?.some((own) => own.externalId === hostelId)
  )

  if (query.isPending) {
    return (
      <PageContainer className="space-y-6">
        <BackLink />
        <div role="status" aria-label="Loading hostel" className="space-y-6">
          <Skeleton className="h-9 w-2/3 max-w-md" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </PageContainer>
    )
  }

  if (query.isError || !hostel) {
    const notFound = isHostelNotFound(query.error)
    return (
      <PageContainer className="space-y-6">
        <BackLink />
        <EmptyState
          icon={SearchXIcon}
          title={notFound ? "We couldn't find that hostel" : "We couldn't load this hostel"}
          description={
            notFound
              ? "It may have been removed, or the link is wrong."
              : getApiErrorMessage(query.error)
          }
          action={
            notFound ? (
              <Button asChild variant="outline">
                <Link to="/hostels">All hostels</Link>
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

  return (
    <PageContainer className="section-stack">
      <BackLink />

      <IllustratedHeader
        scene="lodge"
        title={hostel.hostelName}
        description={
          <span className="inline-flex items-center gap-2">
            <MapPinIcon aria-hidden className="size-4" />
            {hostel.cityLocation}
          </span>
        }
        actions={
          <>
            <HostelStatusBadge status={hostel.status} />
            {isOwner && <EditHostelDialog hostel={hostel} />}
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <HostelPools hostelId={hostel.externalId} />
        <BoardLinkCard qrSlugKey={hostel.qrSlugKey} hostelName={hostel.hostelName} />
      </div>
    </PageContainer>
  )
}
