// Shapes of the /v1/itineraries endpoints in haven-api-docs.json.

export type Visibility = "PRIVATE" | "PUBLIC"

/** Free-form JSON on the backend. Haven's UI stores its notes under `notes`. */
export type ActivityNotes = Record<string, unknown>

export interface ItinerarySummary {
  itineraryExternalId: string
  title: string
  description: string | null
  visibility: Visibility
  creatorExternalId: string | null
}

export interface Waypoint {
  externalId: string
  locationName: string
  mapUrl: string | null
  sequencePosition: number
  timeWindow: string | null
  activityNotes: ActivityNotes | null
}

export interface ItineraryDay {
  externalId: string
  dayNumber: number
  imgUrl: string | null
  waypoints: Waypoint[]
}

export interface ItineraryDetails {
  externalId: string
  title: string
  description: string | null
  visibility: Visibility
  totalClonesCount: number
  creatorExternalId: string
  imgUrl: string | null
  /** True when this itinerary is a copy of another one. */
  cloned: boolean
  days: ItineraryDay[]
}

/** PATCH ignores null fields, so a region can be set but not cleared. */
export interface ItineraryRequest {
  title?: string
  description?: string
  visibility?: Visibility
  stateId?: number
}

/** `city` is required when adding and ignored when updating. */
export interface WaypointRequest {
  locationName?: string
  city?: string
  mapUrl?: string
  sequencePosition?: number
  timeWindow?: string
  activityNotes?: ActivityNotes
}
