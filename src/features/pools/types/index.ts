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

export interface Pool {
  externalId: string
  type: PoolType
  /** The organiser's user externalId. */
  ownerId: string
  hostelHubId: string | null
  capacity: number
  filledSeats: number
  availableSeats: number
  status: PoolStatus
  /** Transport details; null for activity pools, which the backend doesn't fill in yet. */
  details: TransportPoolDetails | null
  createdAt: string
  updatedAt: string | null
}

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
 * are externalIds. activityId is left out until it's decided what it refers to.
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
      activityTime: string
      price?: number
    }
)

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
