import { z } from "zod"

import type { CreatePoolRequest, Pool, UpdatePoolRequest, VehicleCategory } from "./types"

/** Seats including the driver's passengers; a scooter carries one pillion. */
export const maxSeatsByVehicle: Record<VehicleCategory, number> = {
  CAB: 6,
  SCOOTER: 2,
}
export const MAX_ACTIVITY_SEATS = 30
export const MAX_ACTIVITY_DESCRIPTION = 1000

/** Durations offered on the form, in minutes; "" means not given. */
export const durationOptions = [
  { value: "30", label: "30 min" },
  { value: "60", label: "1 hour" },
  { value: "90", label: "1½ hours" },
  { value: "120", label: "2 hours" },
  { value: "180", label: "3 hours" },
  { value: "240", label: "Half a day (4 h)" },
  { value: "480", label: "A full day (8 h)" },
] as const

function isWebLink(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

// The backend doesn't validate, so these rules live here. Pickup is limited by
// custom_pickup_location varchar(150).
export const createPoolSchema = z
  .object({
    type: z.enum(["TRANSPORT", "ACTIVITY"]),
    /** A hostel externalId, or "" for a pool not tied to a hostel. */
    hostelId: z.string(),
    capacity: z
      .number({ message: "Enter how many seats there are." })
      .int("Use a whole number of seats."),
    creatorJoining: z.boolean(),
    // Shared ride
    pickupLocation: z.string().trim().max(150, "Pickup must be 150 characters or fewer."),
    destinationRegion: z.number().int().optional(),
    /** Typed freely; target_destination_name is varchar(150). */
    destinationName: z.string().trim().max(150, "Destination must be 150 characters or fewer."),
    /** The matching planned stop's externalId, or "". */
    destinationId: z.string(),
    vehicleCategory: z.enum(["CAB", "SCOOTER"]),
    departureTime: z.string(),
    // Group activity
    activityRegion: z.number().int().optional(),
    activityName: z.string().trim().max(150, "Keep the name to 150 characters or fewer."),
    /** Where it happens; typed freely or picked from planned stops. */
    activityLocation: z.string().trim().max(150, "Keep the place to 150 characters or fewer."),
    /** The matching planned stop's externalId, or "". */
    activityWaypointId: z.string(),
    activityTime: z.string(),
    durationMinutes: z.string(),
    meetingPoint: z.string().trim().max(150, "Meeting point must be 150 characters or fewer."),
    price: z.string().trim(),
    description: z
      .string()
      .trim()
      .max(MAX_ACTIVITY_DESCRIPTION, `Keep the description to ${MAX_ACTIVITY_DESCRIPTION} characters or fewer.`),
    bookingUrl: z.string().trim().max(500, "Keep the link to 500 characters or fewer."),
  })
  .superRefine((values, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message })
    const isFuture = (value: string) => {
      const date = new Date(value)
      return !Number.isNaN(date.getTime()) && date.getTime() > Date.now()
    }

    if (values.type === "TRANSPORT") {
      if (!values.pickupLocation) issue("pickupLocation", "Say where everyone meets.")
      if (!values.destinationName) issue("destinationName", "Say where the ride is going.")
      if (!values.departureTime) issue("departureTime", "Choose when you're leaving.")
      else if (!isFuture(values.departureTime)) issue("departureTime", "Choose a time in the future.")

      const max = maxSeatsByVehicle[values.vehicleCategory]
      if (values.capacity < 2 || values.capacity > max) {
        issue("capacity", `A ${values.vehicleCategory === "CAB" ? "cab" : "scooter"} takes 2 to ${max} people.`)
      }
    } else {
      if (!values.activityName) issue("activityName", "Say what the group is doing.")
      if (!values.activityLocation) issue("activityLocation", "Say where it happens.")
      if (!values.activityTime) issue("activityTime", "Choose when it starts.")
      else if (!isFuture(values.activityTime)) issue("activityTime", "Choose a time in the future.")
      if (values.capacity < 2 || values.capacity > MAX_ACTIVITY_SEATS) {
        issue("capacity", `Groups take 2 to ${MAX_ACTIVITY_SEATS} people.`)
      }
      if (values.price && !/^\d+(\.\d{1,2})?$/.test(values.price)) {
        issue("price", "Enter an amount like 500 or 499.50.")
      }
      if (values.bookingUrl && !isWebLink(values.bookingUrl)) {
        issue("bookingUrl", "Enter a web link starting with https:// or http://.")
      }
    }
  })

export type CreatePoolValues = z.infer<typeof createPoolSchema>

/** datetime-local gives "YYYY-MM-DDTHH:mm"; the backend expects seconds too. */
function toLocalDateTime(value: string) {
  return value.length === 16 ? `${value}:00` : value
}

export function toCreatePoolRequest(values: CreatePoolValues): CreatePoolRequest {
  const common = {
    hostelHubId: values.hostelId || undefined,
    capacity: values.capacity,
    creatorJoining: values.creatorJoining,
  }
  return values.type === "TRANSPORT"
    ? {
        ...common,
        type: "TRANSPORT",
        pickupLocation: values.pickupLocation,
        targetWaypointId: values.destinationId || undefined,
        targetDestinationName: values.destinationName,
        vehicleCategory: values.vehicleCategory,
        departureTime: toLocalDateTime(values.departureTime),
      }
    : {
        ...common,
        type: "ACTIVITY",
        activityName: values.activityName,
        activityTime: toLocalDateTime(values.activityTime),
        targetWaypointId: values.activityWaypointId || undefined,
        location: values.activityLocation,
        meetingPoint: values.meetingPoint || undefined,
        durationMinutes: values.durationMinutes ? Number(values.durationMinutes) : undefined,
        pricePerPerson: values.price ? Number(values.price) : undefined,
        description: values.description || undefined,
        bookingUrl: values.bookingUrl || undefined,
      }
}

// Editing a pool ------------------------------------------------------------

/** "2026-12-19T19:11:16.65" → "2026-12-19T19:11", for datetime-local inputs. */
function toInputDateTime(value: string | null | undefined) {
  return value ? value.slice(0, 16) : ""
}

/** The edit form's starting values, taken from the pool as it is now. */
export function getEditPoolValues(pool: Pool) {
  const base = {
    capacity: pool.capacity,
    pickupLocation: "",
    destinationName: "",
    vehicleCategory: "CAB" as VehicleCategory,
    departureTime: "",
    activityName: "",
    location: "",
    meetingPoint: "",
    activityTime: "",
    durationMinutes: "",
    price: "",
    description: "",
    bookingUrl: "",
  }
  if (pool.type === "TRANSPORT") {
    const details = pool.details
    return {
      ...base,
      pickupLocation: details?.customPickupLocation ?? "",
      destinationName: details?.targetDestinationName || details?.targetWaypointName || "",
      vehicleCategory: details?.vehicleCategory ?? "CAB",
      departureTime: toInputDateTime(details?.departureTime),
    }
  }
  const details = pool.details
  return {
    ...base,
    activityName: details?.activityName ?? "",
    location: details?.location || details?.targetWaypointName || "",
    meetingPoint: details?.meetingPoint ?? "",
    activityTime: toInputDateTime(details?.activityTime),
    durationMinutes: details?.durationMinutes ? String(details.durationMinutes) : "",
    price: details?.pricePerPerson === null || details?.pricePerPerson === undefined ? "" : String(details.pricePerPerson),
    description: details?.description ?? "",
    bookingUrl: details?.bookingUrl ?? "",
  }
}

export type EditPoolValues = ReturnType<typeof getEditPoolValues>

/** The edit form's rules depend on the pool: its type, seats taken and current values. */
export function makeEditPoolSchema(pool: Pool) {
  const initial = getEditPoolValues(pool)
  const text = (max: number, label: string) =>
    z.string().trim().max(max, `${label} must be ${max} characters or fewer.`)

  return z
    .object({
      capacity: z
        .number({ message: "Enter how many seats there are." })
        .int("Use a whole number of seats."),
      pickupLocation: text(150, "Pickup"),
      destinationName: text(150, "Destination"),
      vehicleCategory: z.enum(["CAB", "SCOOTER"]),
      departureTime: z.string(),
      activityName: text(150, "The name"),
      location: text(150, "The place"),
      meetingPoint: text(150, "Meeting point"),
      activityTime: z.string(),
      durationMinutes: z.string(),
      price: z.string().trim(),
      description: text(MAX_ACTIVITY_DESCRIPTION, "The description"),
      bookingUrl: text(500, "The link"),
    })
    .superRefine((values, ctx) => {
      const issue = (path: string, message: string) =>
        ctx.addIssue({ code: "custom", path: [path], message })
      // Only a changed time has to be in the future; a locked pool may be past it.
      const checkTime = (field: "departureTime" | "activityTime", missing: string) => {
        const value = values[field]
        if (!value) issue(field, missing)
        else if (value !== initial[field]) {
          const date = new Date(value)
          if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
            issue(field, "Choose a time in the future.")
          }
        }
      }

      const max =
        pool.type === "TRANSPORT" ? maxSeatsByVehicle[values.vehicleCategory] : MAX_ACTIVITY_SEATS
      const min = Math.max(2, pool.filledSeats)
      if (values.capacity < min || values.capacity > max) {
        issue(
          "capacity",
          pool.filledSeats > 2
            ? `${pool.filledSeats} seats are already taken, so choose ${min} to ${max}.`
            : `Choose 2 to ${max} seats.`
        )
      }

      if (pool.type === "TRANSPORT") {
        if (!values.pickupLocation) issue("pickupLocation", "Say where everyone meets.")
        if (!values.destinationName) issue("destinationName", "Say where the ride is going.")
        checkTime("departureTime", "Choose when you're leaving.")
      } else {
        if (!values.activityName) issue("activityName", "Say what the group is doing.")
        if (!values.location) issue("location", "Say where it happens.")
        checkTime("activityTime", "Choose when it starts.")
        if (values.price && !/^\d+(\.\d{1,2})?$/.test(values.price)) {
          issue("price", "Enter an amount like 500 or 499.50.")
        }
        // The API can't clear a number, only change it.
        if (!values.price && initial.price) issue("price", "Enter 0 if it's free now.")
        if (values.bookingUrl && !isWebLink(values.bookingUrl)) {
          issue("bookingUrl", "Enter a web link starting with https:// or http://.")
        }
      }
    })
}

/** Only what changed. Leaving a field out keeps it; "" clears optional text. */
export function toUpdatePoolRequest(pool: Pool, values: EditPoolValues): UpdatePoolRequest {
  const initial = getEditPoolValues(pool)
  const changed = <K extends keyof EditPoolValues>(key: K) => values[key] !== initial[key]
  const body: UpdatePoolRequest = {}

  if (changed("capacity")) body.capacity = values.capacity
  if (pool.type === "TRANSPORT") {
    if (changed("pickupLocation")) body.pickupLocation = values.pickupLocation
    if (changed("destinationName")) body.targetDestinationName = values.destinationName
    if (changed("vehicleCategory")) body.vehicleCategory = values.vehicleCategory
    if (changed("departureTime")) body.departureTime = toLocalDateTime(values.departureTime)
  } else {
    if (changed("activityName")) body.activityName = values.activityName
    if (changed("location")) body.location = values.location
    if (changed("meetingPoint")) body.meetingPoint = values.meetingPoint
    if (changed("activityTime")) body.activityTime = toLocalDateTime(values.activityTime)
    if (changed("durationMinutes") && values.durationMinutes) {
      body.durationMinutes = Number(values.durationMinutes)
    }
    if (changed("price") && values.price) body.pricePerPerson = Number(values.price)
    if (changed("description")) body.description = values.description
    if (changed("bookingUrl")) body.bookingUrl = values.bookingUrl
  }
  return body
}
