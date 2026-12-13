import type * as React from "react"
import { CarIcon, LogInIcon, MapPinIcon, PlusIcon, SearchXIcon } from "lucide-react"
import { Link, useLocation, useParams } from "react-router-dom"

import { AppHeader } from "@/components/layout/app-header"
import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/layout/page-header"
import { Section } from "@/components/layout/section"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AccountMenu } from "@/features/auth/components/account-menu"
import type { RedirectState } from "@/features/auth/components/route-guards"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { PoolGrid, PoolGridSkeleton } from "@/features/pools/components/pool-grid"
import { isPastDeparture } from "@/features/pools/format"
import { getApiErrorMessage } from "@/lib/api-error"

import { sortPoolsForBoard } from "../format"
import { isHostelNotFound, useHostelBoard, useHostelPools } from "../hooks/use-hostels"

function BoardHeader() {
  const { status } = useAuth()
  const location = useLocation()

  return (
    <AppHeader
      items={[]}
      actions={
        status === "authenticated" ? (
          <AccountMenu />
        ) : status === "unauthenticated" ? (
          <Button asChild variant="outline">
            <Link to="/login" state={{ from: location } satisfies RedirectState}>
              <LogInIcon aria-hidden />
              Log in
            </Link>
          </Button>
        ) : null
      }
    />
  )
}

function BoardPools({ hostelId }: { hostelId: string }) {
  const { status } = useAuth()
  const query = useHostelPools(hostelId)
  // Only pools a guest can still join: open, and not past their departure.
  const openPools = sortPoolsForBoard(query.data ?? []).filter(
    (pool) => pool.status === "OPEN" && !isPastDeparture(pool)
  )

  let content: React.ReactNode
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
  } else if (openPools.length === 0) {
    content = (
      <EmptyState
        icon={CarIcon}
        title="No open pools right now"
        description="Start one and other guests can join you."
      />
    )
  } else {
    content = <PoolGrid pools={openPools} showHostel={false} />
  }

  return (
    <Section
      title="Open pools"
      description={
        status === "unauthenticated"
          ? "Log in or sign up to join a pool or start your own."
          : "Join a shared ride or activity, or start your own."
      }
      action={
        <Button asChild>
          {/* Logged-out guests are sent to log in first and brought back here. */}
          <Link to={`/pools/new?hostel=${hostelId}`}>
            <PlusIcon aria-hidden />
            Start a pool
          </Link>
        </Button>
      }
    >
      <div aria-live="polite">{content}</div>
    </Section>
  )
}

/** The public page behind a hostel's QR code. */
export function HostelBoardPage() {
  const { qrSlugKey = "" } = useParams()
  const query = useHostelBoard(qrSlugKey)
  const hostel = query.data

  let content: React.ReactNode
  if (query.isPending) {
    content = (
      <div role="status" aria-label="Loading hostel board" className="space-y-6">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <PoolGridSkeleton />
      </div>
    )
  } else if (query.isError || !hostel) {
    const notFound = isHostelNotFound(query.error)
    content = (
      <EmptyState
        icon={SearchXIcon}
        title={notFound ? "We couldn't find this hostel's board" : "We couldn't load this board"}
        description={
          notFound
            ? "The QR code or link may be out of date. Ask at reception for the current one."
            : getApiErrorMessage(query.error)
        }
        action={
          !notFound && (
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          )
        }
      />
    )
  } else {
    content = (
      <div className="section-stack">
        <PageHeader
          title={`Welcome to ${hostel.hostelName}`}
          description={
            <span className="inline-flex items-center gap-2">
              <MapPinIcon aria-hidden className="size-4" />
              {hostel.cityLocation}
            </span>
          }
        />
        <BoardPools hostelId={hostel.externalId} />
      </div>
    )
  }

  return (
    <>
      <BoardHeader />
      <main className="py-6 md:py-8">
        <PageContainer>{content}</PageContainer>
      </main>
    </>
  )
}
