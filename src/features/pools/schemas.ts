import { z } from "zod"

import type { CreatePoolRequest, VehicleCategory } from "./types"

/** Seats including the driver's passengers; a scooter carries one pillion. */
export const maxSeatsByVehicle: Record<VehicleCategory, number> = {
  CAB: 6,
  SCOOTER: 2,
}
export const MAX_ACTIVITY_SEATS = 30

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
    activityTime: z.string(),
    price: z.string().trim(),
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
      if (!values.activityTime) issue("activityTime", "Choose when it starts.")
      else if (!isFuture(values.activityTime)) issue("activityTime", "Choose a time in the future.")
      if (values.capacity < 2 || values.capacity > MAX_ACTIVITY_SEATS) {
        issue("capacity", `Groups take 2 to ${MAX_ACTIVITY_SEATS} people.`)
      }
      if (values.price && !/^\d+(\.\d{1,2})?$/.test(values.price)) {
        issue("price", "Enter an amount like 500 or 499.50.")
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
        activityTime: toLocalDateTime(values.activityTime),
        price: values.price ? Number(values.price) : undefined,
      }
}
