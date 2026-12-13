import { getNoteText } from "./notes"
import type { Waypoint } from "./types"

/** One place, merged from every stop with the same name in a region. */
export interface Place {
  key: string
  /** One of the merged stops, for features that must reference a single stop. */
  waypointId: string
  name: string
  timeWindow: string | null
  mapUrl: string | null
  notes: string
  /** How many stops were merged; copies of an itinerary repeat its stops. */
  count: number
}

/** Merges stops by name (ignoring case), keeping the first non-empty details. */
export function groupPlaces(waypoints: Waypoint[]): Place[] {
  const places = new Map<string, Place>()

  for (const waypoint of waypoints) {
    const name = waypoint.locationName.trim()
    const key = name.toLocaleLowerCase()
    const place = places.get(key)
    const notes = getNoteText(waypoint.activityNotes)

    if (!place) {
      places.set(key, {
        key,
        waypointId: waypoint.externalId,
        name,
        timeWindow: waypoint.timeWindow || null,
        mapUrl: waypoint.mapUrl || null,
        notes,
        count: 1,
      })
    } else {
      place.count += 1
      place.timeWindow ??= waypoint.timeWindow || null
      place.mapUrl ??= waypoint.mapUrl || null
      place.notes ||= notes
    }
  }

  return [...places.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  )
}
