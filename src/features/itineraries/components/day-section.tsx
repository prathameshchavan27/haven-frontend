import {
  ArrowDownIcon,
  ArrowUpIcon,
  EllipsisVerticalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"

import { ItineraryDay } from "@/components/shared/itinerary-day"
import { WaypointCard } from "@/components/shared/waypoint-card"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { getExtraNotes, getNoteText } from "../notes"
import type { ItineraryDay as Day, Waypoint } from "../types"

export interface DaySectionActions {
  onAddStop: (day: Day, dayLabel: string) => void
  onDeleteDay: (day: Day, dayLabel: string) => void
  onEditStop: (waypoint: Waypoint) => void
  onDeleteStop: (waypoint: Waypoint) => void
  onMoveStop: (day: Day, from: number, to: number) => void
}

interface DaySectionProps {
  day: Day
  /** 1-based position. The API's dayNumber can repeat after deletions. */
  position: number
  /** Present only for the itinerary's owner. */
  actions?: DaySectionActions
  /** Disables reordering while a move is saving. */
  isReordering?: boolean
}

function renderNotes(waypoint: Waypoint) {
  const text = getNoteText(waypoint.activityNotes)
  const extras = getExtraNotes(waypoint.activityNotes)
  if (!text && extras.length === 0) return undefined

  return (
    <div className="space-y-2">
      {text && <p className="whitespace-pre-line text-foreground">{text}</p>}
      {extras.length > 0 && (
        <dl className="grid gap-1 text-muted-foreground">
          {extras.map(({ label, value }) => (
            <div key={label} className="flex flex-wrap gap-x-2">
              <dt className="font-medium">{label}:</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export function DaySection({ day, position, actions, isReordering }: DaySectionProps) {
  const dayLabel = `Day ${position}`
  const stops = day.waypoints

  return (
    <ItineraryDay
      dayNumber={position}
      emptyMessage={
        actions ? "No stops yet. Add the first place you'll visit." : "Nothing planned for this day yet."
      }
      actions={
        actions && (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => actions.onAddStop(day, dayLabel)}>
              <PlusIcon aria-hidden />
              Add stop
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`More actions for ${dayLabel}`}>
                  <EllipsisVerticalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => actions.onDeleteDay(day, dayLabel)}
                >
                  <Trash2Icon aria-hidden />
                  Delete day
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      }
    >
      {stops.map((waypoint, index) => (
        <WaypointCard
          key={waypoint.externalId}
          position={index + 1}
          name={waypoint.locationName}
          timeWindow={waypoint.timeWindow || undefined}
          mapUrl={waypoint.mapUrl || undefined}
          notes={renderNotes(waypoint)}
          menu={
            actions && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Actions for ${waypoint.locationName}`}
                  >
                    <EllipsisVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onSelect={() => actions.onEditStop(waypoint)}>
                    <PencilIcon aria-hidden />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={index === 0 || isReordering}
                    onSelect={() => actions.onMoveStop(day, index, index - 1)}
                  >
                    <ArrowUpIcon aria-hidden />
                    Move up
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={index === stops.length - 1 || isReordering}
                    onSelect={() => actions.onMoveStop(day, index, index + 1)}
                  >
                    <ArrowDownIcon aria-hidden />
                    Move down
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => actions.onDeleteStop(waypoint)}
                  >
                    <Trash2Icon aria-hidden />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )
          }
        />
      ))}
    </ItineraryDay>
  )
}
