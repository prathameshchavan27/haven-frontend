import type { Hostel } from "@/features/hostels/types"

import type { Pool, PoolStatus, VehicleCategory } from "./types"

export const vehicleLabels: Record<VehicleCategory, string> = {
  CAB: "Cab",
  SCOOTER: "Scooter",
}

export const typeLabels = {
  TRANSPORT: "Shared ride",
  ACTIVITY: "Group activity",
} as const

export const statusLabels: Record<PoolStatus, string> = {
  OPEN: "Open",
  LOCKED: "Locked",
  DEPARTED: "Departed",
  CANCELED: "Canceled",
}

/** Where a ride goes; older pools may only have a linked stop's name. */
export function getPoolDestination(pool: Pool) {
  const details = pool.details
  return (details?.targetDestinationName || details?.targetWaypointName)?.trim() || undefined
}

/** e.g. "Cab to Badrinath". Activity pools carry no details yet. */
export function getPoolTitle(pool: Pool) {
  if (pool.type === "ACTIVITY") return "Group activity"
  const vehicle = pool.details?.vehicleCategory
    ? vehicleLabels[pool.details.vehicleCategory]
    : "Shared ride"
  const destination = getPoolDestination(pool)
  if (destination) return `${vehicle} to ${destination}`
  const pickup = pool.details?.customPickupLocation?.trim()
  return pickup ? `${vehicle} from ${pickup}` : vehicle
}

export function getHostelLabel(hostel: Hostel | undefined) {
  if (!hostel) return undefined
  return `${hostel.hostelName}, ${hostel.cityLocation}`
}

/** The backend sends local times without a zone, so parse them as local. */
export function parseLocalDateTime(value: string | null | undefined) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
})

export function formatDeparture(value: string | null | undefined) {
  const date = parseLocalDateTime(value)
  return date ? dateTimeFormat.format(date) : undefined
}

/** True for an open pool whose departure time has gone by. */
export function isPastDeparture(pool: Pool) {
  const date = parseLocalDateTime(pool.details?.departureTime)
  return pool.status === "OPEN" && date !== null && date.getTime() < Date.now()
}
