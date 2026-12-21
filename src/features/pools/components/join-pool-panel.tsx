import * as React from "react"
import { CircleAlertIcon, LogInIcon, PartyPopperIcon, UsersIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { StatusBadge } from "@/components/shared/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAuthLink } from "@/features/auth/components/route-guards"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { getApiErrorMessage } from "@/lib/api-error"

import { getCancelErrorMessage, getJoinError } from "../api/pool-errors"
import { isPastDeparture } from "../format"
import { useCancelMembership, useJoinPool, useMyMembership } from "../hooks/use-pools"
import type { Pool, PoolMember } from "../types"
import { PoolOwnerActions } from "./pool-owner-actions"
import { PoolRequestsPanel } from "./pool-requests-panel"
import { PoolTravellersCard } from "./pool-travellers-card"

/** Seats one person can ask for: their own plus a few friends. */
const MAX_SEATS_PER_REQUEST = 4

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

function MembershipStatus({ pool, membership }: { pool: Pool; membership: PoolMember }) {
  const cancelMembership = useCancelMembership(pool.externalId)
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const confirmed = membership.approvalStatus === "CONFIRMED"
  const seats = plural(membership.requestedSeats, "seat")

  async function handleCancel() {
    try {
      await cancelMembership.mutateAsync(membership.externalId)
      toast.success(confirmed ? "You've left the pool." : "Your request was cancelled.")
      setConfirmOpen(false)
    } catch (error) {
      toast.error(getCancelErrorMessage(error))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Your request</span>
        <StatusBadge status={confirmed ? "confirmed" : "pending"} />
      </div>
      {confirmed ? (
        <Alert variant="success">
          <PartyPopperIcon aria-hidden />
          <AlertDescription>You're in. The organiser confirmed {seats} for you.</AlertDescription>
        </Alert>
      ) : (
        <p className="text-sm text-muted-foreground">
          You asked for {seats}. The organiser will approve or decline it.
        </p>
      )}
      <Button variant="outline" className="w-full" onClick={() => setConfirmOpen(true)}>
        {confirmed ? "Leave pool" : "Cancel request"}
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        destructive
        pending={cancelMembership.isPending}
        title={confirmed ? "Leave this pool?" : "Cancel your request?"}
        description={
          confirmed
            ? `Your ${seats} will be freed for others. You can ask again while the pool is open.`
            : `You'll give up your place in line for ${seats}. You can ask again while the pool is open.`
        }
        confirmLabel={confirmed ? "Leave pool" : "Cancel request"}
        pendingLabel={confirmed ? "Leaving…" : "Cancelling…"}
        onConfirm={handleCancel}
      />
    </div>
  )
}

function JoinForm({ pool }: { pool: Pool }) {
  const joinPool = useJoinPool(pool.externalId)
  const maxSeats = Math.max(1, Math.min(pool.availableSeats, MAX_SEATS_PER_REQUEST))
  const [seats, setSeats] = React.useState(1)
  const [joinError, setJoinError] = React.useState<string | null>(null)
  const seatsId = React.useId()

  async function handleJoin() {
    setJoinError(null)
    try {
      await joinPool.mutateAsync(Math.min(seats, maxSeats))
      toast.success("Request sent. The organiser will review it.")
    } catch (error) {
      setJoinError(getJoinError(error).message)
    }
  }

  return (
    <div className="space-y-4">
      {isPastDeparture(pool) && (
        <Alert variant="warning">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            {pool.type === "TRANSPORT" ? "The departure time" : "The start time"} has passed. Check
            with the organiser before joining.
          </AlertDescription>
        </Alert>
      )}
      {joinError && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{joinError}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor={seatsId}>Seats</Label>
        <Select value={String(Math.min(seats, maxSeats))} onValueChange={(value) => setSeats(Number(value))}>
          <SelectTrigger id={seatsId}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: maxSeats }, (_, index) => index + 1).map((count) => (
              <SelectItem key={count} value={String(count)}>
                {count === 1 ? "Just me" : `${count} seats (me + ${count - 1})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button className="w-full" size="lg" onClick={handleJoin} disabled={joinPool.isPending}>
        {joinPool.isPending ? <Spinner aria-hidden /> : <UsersIcon aria-hidden />}
        {joinPool.isPending ? "Sending request…" : "Request to join"}
      </Button>
      <p className="text-sm text-muted-foreground">
        The organiser reviews each request before seats are confirmed.
      </p>
    </div>
  )
}

function GuestJoin({ pool }: { pool: Pool }) {
  const login = useAuthLink()
  const open = pool.status === "OPEN" && pool.availableSeats > 0

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {open
          ? "Log in or sign up to ask the organiser for a seat."
          : "This pool isn't taking requests right now."}
      </p>
      {open && (
        <Button asChild className="w-full" size="lg">
          <Link to={login.to} state={login.state}>
            <LogInIcon aria-hidden />
            Log in to join
          </Link>
        </Button>
      )}
    </div>
  )
}

export function JoinPoolPanel({ pool }: { pool: Pool }) {
  const { user } = useAuth()
  const isOwner = user?.externalId === pool.ownerId
  const myMembership = useMyMembership(pool.externalId, { enabled: Boolean(user) && !isOwner })

  if (isOwner) {
    return (
      <div className="space-y-6">
        <PoolOwnerActions pool={pool} />
        <PoolRequestsPanel pool={pool} />
      </div>
    )
  }

  const membership = myMembership.data
  const active =
    membership && (membership.approvalStatus === "PENDING" || membership.approvalStatus === "CONFIRMED")

  let body: React.ReactNode
  if (!user) {
    body = <GuestJoin pool={pool} />
  } else if (myMembership.isPending) {
    body = (
      <div role="status" aria-label="Loading your request" className="space-y-3">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-11 w-full" />
      </div>
    )
  } else if (myMembership.isError) {
    body = (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {getApiErrorMessage(myMembership.error, "We couldn't check your request.")}
        </p>
        <Button variant="outline" onClick={() => myMembership.refetch()}>
          Try again
        </Button>
      </div>
    )
  } else if (active) {
    body = <MembershipStatus pool={pool} membership={membership} />
  } else if (membership?.approvalStatus === "REJECTED") {
    body = (
      <div className="space-y-2">
        <StatusBadge status="rejected" />
        <p className="text-sm text-muted-foreground">The organiser declined your request for this pool.</p>
      </div>
    )
  } else if (pool.status !== "OPEN") {
    body = (
      <p className="text-sm text-muted-foreground">
        {pool.status === "LOCKED"
          ? "This pool is full or no longer taking requests."
          : pool.status === "DEPARTED"
            ? pool.type === "TRANSPORT"
              ? "This ride has already left."
              : "This activity has already happened."
            : "The organiser cancelled this pool."}
      </p>
    )
  } else if (pool.availableSeats < 1) {
    body = <p className="text-sm text-muted-foreground">There are no free seats right now.</p>
  } else {
    body = <JoinForm pool={pool} />
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Join this pool</h2>
          </CardTitle>
          {!active && pool.status === "OPEN" && (myMembership.isSuccess || !user) && (
            <CardDescription>{plural(pool.availableSeats, "seat")} free</CardDescription>
          )}
        </CardHeader>
        <CardContent>{body}</CardContent>
      </Card>
      <PoolTravellersCard pool={pool} />
    </div>
  )
}
