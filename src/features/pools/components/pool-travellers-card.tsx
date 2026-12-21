import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/features/auth/hooks/auth-context"
import { GenderIcon } from "@/features/profile/components/gender-icon"

import { usePoolMembers } from "../hooks/use-pools"
import type { Pool, PoolMember } from "../types"

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

function travellerName(member: PoolMember) {
  return member.username || `Traveller ${member.passengerId.slice(0, 4).toUpperCase()}`
}

function travellerLabel(member: PoolMember, pool: Pool, viewerId: string | undefined) {
  if (member.passengerId === viewerId) return "You"
  const name = travellerName(member)
  return member.passengerId === pool.ownerId ? `${name} (organiser)` : name
}

/**
 * Confirmed travellers, for anyone who isn't the organiser. The API returns
 * only confirmed members to them; pending and declined requests stay private.
 */
export function PoolTravellersCard({ pool }: { pool: Pool }) {
  const { user } = useAuth()
  const members = usePoolMembers(pool.externalId, { enabled: true })

  // A list that won't load isn't worth an error next to the join panel.
  if (!members.isSuccess) return null

  const going = members.data.filter((member) => member.approvalStatus === "CONFIRMED")
  if (going.length === 0) return null

  const seats = going.reduce((total, member) => total + member.requestedSeats, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Who's going</h2>
        </CardTitle>
        <CardDescription>
          {plural(going.length, "traveller")} · {plural(seats, "seat")} taken
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {going.map((member) => {
            const label = travellerLabel(member, pool, user?.externalId)
            return (
              <li key={member.externalId} className="flex items-center gap-3 py-3">
                <Avatar size="sm">
                  <AvatarFallback>
                    {member.username ? Array.from(member.username)[0]?.toUpperCase() : label === "You" ? "Y" : label.at(-4)}
                  </AvatarFallback>
                </Avatar>
                <p className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium">
                  <span className="truncate">{label}</span>
                  <GenderIcon gender={member.gender} />
                </p>
                <span className="text-sm text-muted-foreground">
                  {plural(member.requestedSeats, "seat")}
                </span>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
