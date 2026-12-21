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

/**
 * Where a ride goes, or where an activity happens. Older pools may only have
 * a linked stop's name.
 */
export function getPoolDestination(pool: Pool) {
  const details = pool.details
  const name =
    pool.type === "TRANSPORT"
      ? pool.details?.targetDestinationName || details?.targetWaypointName
      : pool.details?.location || details?.targetWaypointName
  return name?.trim() || undefined
}

/** When a ride leaves or an activity starts. */
export function getPoolTime(pool: Pool) {
  return pool.type === "TRANSPORT" ? pool.details?.departureTime : pool.details?.activityTime
}

/** e.g. "Cab to Badrinath" or "Rafting at Shivpuri". */
export function getPoolTitle(pool: Pool) {
  if (pool.type === "ACTIVITY") return pool.details?.activityName?.trim() || "Group activity"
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

/** e.g. "45 min", "2 h" or "1 h 30 min". */
export function formatDuration(minutes: number | null | undefined) {
  if (!minutes || minutes < 1) return undefined
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

const priceFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** e.g. "₹500", or "Free" for 0. Undefined when not given. */
export function formatPrice(price: number | null | undefined) {
  if (price === null || price === undefined) return undefined
  return price === 0 ? "Free" : priceFormat.format(price)
}

/** e.g. "₹500 per person", or "Free". */
export function formatPricePerPerson(price: number | null | undefined) {
  const formatted = formatPrice(price)
  return formatted && price ? `${formatted} per person` : formatted
}

/** True for an open pool whose departure or start time has gone by. */
export function isPastDeparture(pool: Pool) {
  const date = parseLocalDateTime(getPoolTime(pool))
  return pool.status === "OPEN" && date !== null && date.getTime() < Date.now()
}
