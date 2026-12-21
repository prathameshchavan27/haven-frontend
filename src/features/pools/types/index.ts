import type { Gender } from "@/features/profile/genders"

// Shapes of the /v1/pools and /v1/pool-members endpoints in haven-api-docs.json.

export type PoolType = "TRANSPORT" | "ACTIVITY"
export type PoolStatus = "OPEN" | "LOCKED" | "DEPARTED" | "CANCELED"
export type ApprovalStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED"
export type VehicleCategory = "CAB" | "SCOOTER"

export interface TransportPoolDetails {
  customPickupLocation: string | null
  /** The planned stop the ride goes to, if it was linked to one. */
  targetWaypointId: string | null
  /** The linked stop's name; null without one. */
  targetWaypointName?: string | null
  /** Where the ride goes, e.g. "Badrinath". Always set by current backends. */
  targetDestinationName?: string | null
  vehicleCategory: VehicleCategory | null
  /** Local time without a zone, e.g. "2026-09-20T08:30:00". */
  departureTime: string | null
}

export interface ActivityPoolDetails {
  /** What the group is doing, e.g. "Rafting at Shivpuri". Always set. */
  activityName: string | null
  /** Local time without a zone, e.g. "2026-09-20T08:30:00". */
  activityTime: string | null
  /** Where it happens, typed or taken from the linked stop. */
  location?: string | null
  /** The planned stop it happens at, if linked. */
  targetWaypointId?: string | null
  targetWaypointName?: string | null
  meetingPoint?: string | null
  durationMinutes?: number | null
  /** Informational only, in INR. */
  pricePerPerson?: number | null
  description?: string | null
  /** An http or https link for booking. */
  bookingUrl?: string | null
}

interface PoolBase {
  externalId: string
  /** The organiser's user externalId. */
  ownerId: string
  hostelHubId: string | null
  capacity: number
  filledSeats: number
  availableSeats: number
  status: PoolStatus
  createdAt: string
  updatedAt: string | null
}

export interface TransportPool extends PoolBase {
  type: "TRANSPORT"
  details: TransportPoolDetails | null
}

export interface ActivityPool extends PoolBase {
  type: "ACTIVITY"
  /** Null from older backends, which didn't fill activity details in. */
  details: ActivityPoolDetails | null
}

export type Pool = TransportPool | ActivityPool

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  /** Zero-based. */
  number: number
  size: number
  first: boolean
  last: boolean
}

export interface PoolFilters {
  type?: PoolType
  status?: PoolStatus
  /** Zero-based. */
  page: number
}

/**
 * Mirrors the backend's CreatePoolRequest. hostelHubId and targetWaypointId
 * are externalIds.
 */
export type CreatePoolRequest = {
  hostelHubId?: string
  capacity: number
  creatorJoining: boolean
} & (
  | {
      type: "TRANSPORT"
      pickupLocation: string
      /** Optional: a destination doesn't have to be a planned stop. */
      targetWaypointId?: string
      /** Required without a waypoint; max 150 characters. */
      targetDestinationName: string
      vehicleCategory: VehicleCategory
      /** Local time without a zone, e.g. "2026-12-20T09:00:00". */
      departureTime: string
    }
  | {
      type: "ACTIVITY"
      /** Required unless a waypoint is linked, whose name is then used. */
      activityName: string
      /** Must be in the future. */
      activityTime: string
      targetWaypointId?: string
      /** Where it happens, e.g. "Beatles Ashram, Rishikesh"; max 150. */
      location?: string
      meetingPoint?: string
      /** At least 1. */
      durationMinutes?: number
      /** At least 0; INR. */
      pricePerPerson?: number
      /** Up to 1000 characters. */
      description?: string
      /** http or https only. */
      bookingUrl?: string
    }
)

/**
 * PATCH /v1/pools/{id}, organiser only, while OPEN or LOCKED. Left-out fields
 * keep their value; "" clears an optional text field. Fields for the other
 * pool type are refused with a 400, and a capacity below the seats already
 * filled with a 409. Type, hostel and waypoint link can't change.
 */
export interface UpdatePoolRequest {
  capacity?: number
  // Shared ride
  pickupLocation?: string
  targetDestinationName?: string
  vehicleCategory?: VehicleCategory
  departureTime?: string
  // Group activity
  activityName?: string
  location?: string
  meetingPoint?: string
  activityTime?: string
  durationMinutes?: number
  pricePerPerson?: number
  description?: string
  bookingUrl?: string
}

export interface PoolMember {
  externalId: string
  poolExternalId: string
  /** The traveller's user externalId. */
  passengerId: string
  /** Missing from older backends. */
  username?: string | null
  /** Null for guests, for users who haven't set it, and on older backends. */
  gender?: Gender | null
  approvalStatus: ApprovalStatus
  requestedSeats: number
}

export interface JoinPoolResponse {
  poolMemberExternalId: string
  poolExternalId: string
  requestedSeats: number
  approvalStatus: ApprovalStatus
}
