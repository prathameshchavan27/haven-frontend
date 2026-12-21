import * as React from "react"
import { CheckIcon, InboxIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { StatusBadge } from "@/components/shared/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { GenderIcon } from "@/features/profile/components/gender-icon"
import { getApiErrorMessage } from "@/lib/api-error"

import { getApproveErrorMessage, getRejectErrorMessage } from "../api/pool-errors"
import { useApproveMember, usePoolMembers, useRejectMember } from "../hooks/use-pools"
import type { ApprovalStatus, Pool, PoolMember } from "../types"

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

/** Older backends send no username, so fall back to a short, stable code. */
function memberLabel(member: PoolMember, ownerId: string) {
  if (member.passengerId === ownerId) return "You (organiser)"
  return member.username || `Traveller ${member.passengerId.slice(0, 4).toUpperCase()}`
}

const statusBadge: Record<ApprovalStatus, "pending" | "confirmed" | "rejected" | "cancelled"> = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
}

function MemberRow({
  member,
  label,
  action,
}: {
  member: PoolMember
  label: string
  action?: React.ReactNode
}) {
  return (
    <li className="flex items-center gap-3 py-3">
      <Avatar size="sm">
        <AvatarFallback>
          {label.startsWith("You") ? "Y" : member.username ? Array.from(member.username)[0]?.toUpperCase() : label.slice(-4, -3)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <span className="truncate">{label}</span>
          <GenderIcon gender={member.gender} />
        </p>
        <p className="text-sm text-muted-foreground">{plural(member.requestedSeats, "seat")}</p>
      </div>
      {action ?? <StatusBadge status={statusBadge[member.approvalStatus]} />}
    </li>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      <ul className="divide-y divide-border">{children}</ul>
    </section>
  )
}

/** The organiser's view of who asked to join, with approvals. */
export function PoolRequestsPanel({ pool }: { pool: Pool }) {
  const members = usePoolMembers(pool.externalId, { enabled: true })
  const approve = useApproveMember(pool.externalId)
  const reject = useRejectMember(pool.externalId)
  const busy = approve.isPending || reject.isPending

  const all = members.data ?? []
  const waiting = all.filter((m) => m.approvalStatus === "PENDING")
  const going = all.filter((m) => m.approvalStatus === "CONFIRMED")
  const closed = all.filter((m) => m.approvalStatus === "CANCELLED" || m.approvalStatus === "REJECTED")

  async function handleApprove(member: PoolMember) {
    try {
      await approve.mutateAsync(member.externalId)
      toast.success(`Approved ${memberLabel(member, pool.ownerId)} for ${plural(member.requestedSeats, "seat")}.`)
    } catch (error) {
      toast.error(getApproveErrorMessage(error))
    }
  }

  async function handleReject(member: PoolMember) {
    try {
      await reject.mutateAsync(member.externalId)
      toast.success(`Declined ${memberLabel(member, pool.ownerId)}'s request.`)
    } catch (error) {
      toast.error(getRejectErrorMessage(error))
    }
  }

  let body: React.ReactNode
  if (members.isPending) {
    body = (
      <div role="status" aria-label="Loading requests" className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  } else if (members.isError) {
    body = (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {getApiErrorMessage(members.error, "We couldn't load the requests.")}
        </p>
        <Button variant="outline" onClick={() => members.refetch()}>
          Try again
        </Button>
      </div>
    )
  } else {
    body = (
      <div className="space-y-5">
        {waiting.length > 0 ? (
          <Section title="Waiting for you">
            {waiting.map((member) => {
              const label = memberLabel(member, pool.ownerId)
              const tooMany = member.requestedSeats > pool.availableSeats
              const isApproving = approve.isPending && approve.variables === member.externalId
              const isRejecting = reject.isPending && reject.variables === member.externalId
              const blocked = pool.status !== "OPEN" || tooMany
              return (
                <MemberRow
                  key={member.externalId}
                  member={member}
                  label={label}
                  action={
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleReject(member)}
                          disabled={busy}
                          aria-label={`Decline ${label}`}
                          title="Decline"
                        >
                          {isRejecting ? <Spinner aria-hidden /> : <XIcon aria-hidden />}
                        </Button>
                        <Button
                          size="default"
                          onClick={() => handleApprove(member)}
                          disabled={blocked || busy}
                          aria-label={`Approve ${label}, ${plural(member.requestedSeats, "seat")}`}
                        >
                          {isApproving ? <Spinner aria-hidden /> : <CheckIcon aria-hidden />}
                          {isApproving ? "Approving…" : "Approve"}
                        </Button>
                      </div>
                      {tooMany && pool.status === "OPEN" && (
                        <span className="text-xs text-muted-foreground">
                          Only {plural(pool.availableSeats, "seat")} free
                        </span>
                      )}
                    </div>
                  }
                />
              )
            })}
          </Section>
        ) : (
          <div className="flex items-start gap-3 rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            <InboxIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {pool.status === "OPEN"
              ? "No requests waiting. Share the pool with travellers at your hostel."
              : "No requests waiting."}
          </div>
        )}

        {going.length > 0 && (
          <Section title="Going">
            {going.map((member) => (
              <MemberRow key={member.externalId} member={member} label={memberLabel(member, pool.ownerId)} />
            ))}
          </Section>
        )}

        {closed.length > 0 && (
          <Section title="Cancelled or declined">
            {closed.map((member) => (
              <MemberRow key={member.externalId} member={member} label={memberLabel(member, pool.ownerId)} />
            ))}
          </Section>
        )}
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Requests</h2>
        </CardTitle>
        {members.isSuccess && (
          <CardDescription>
            {waiting.length} waiting · {plural(pool.availableSeats, "seat")} free
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  )
}
