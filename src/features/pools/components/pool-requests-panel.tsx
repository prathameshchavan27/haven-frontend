import * as React from "react"
import { CheckIcon, InboxIcon } from "lucide-react"
import { toast } from "sonner"

import { StatusBadge } from "@/components/shared/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api-error"

import { getApproveErrorMessage } from "../api/pool-errors"
import { useApproveMember, usePoolMembers } from "../hooks/use-pools"
import type { ApprovalStatus, Pool, PoolMember } from "../types"

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

/**
 * The API returns only a user ID for each member, so travellers get a short,
 * stable code from it until it returns their names.
 */
function memberLabel(member: PoolMember, ownerId: string) {
  if (member.passengerId === ownerId) return "You (organiser)"
  return `Traveller ${member.passengerId.slice(0, 4).toUpperCase()}`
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
        <AvatarFallback>{label.startsWith("You") ? "Y" : label.slice(-4, -3)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{label}</p>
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
              const blocked = pool.status !== "OPEN" || tooMany
              return (
                <MemberRow
                  key={member.externalId}
                  member={member}
                  label={label}
                  action={
                    <div className="flex flex-col items-end gap-1">
                      <Button
                        size="default"
                        onClick={() => handleApprove(member)}
                        disabled={blocked || approve.isPending}
                        aria-label={`Approve ${label}, ${plural(member.requestedSeats, "seat")}`}
                      >
                        {isApproving ? <Spinner aria-hidden /> : <CheckIcon aria-hidden />}
                        {isApproving ? "Approving…" : "Approve"}
                      </Button>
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
