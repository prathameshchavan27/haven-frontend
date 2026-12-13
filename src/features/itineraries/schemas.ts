import { z } from "zod"

// The backend doesn't validate requests, so limits come from its columns:
// itinerary title varchar(100), description varchar(150); waypoint
// location_name varchar(150), map_url varchar(500), time_window varchar(50).

export const itinerarySchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your itinerary a title.")
    .max(100, "Title must be 100 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(150, "Description must be 150 characters or fewer."),
  visibility: z.enum(["PRIVATE", "PUBLIC"]),
  stateId: z.number().int().optional(),
})

const optionalUrl = z
  .string()
  .trim()
  .max(500, "Link must be 500 characters or fewer.")
  .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), {
    message: "Enter a full link starting with https://",
  })

export const waypointSchema = z.object({
  locationName: z
    .string()
    .trim()
    .min(1, "Name this stop.")
    .max(150, "Name must be 150 characters or fewer."),
  // Required when adding; the update endpoint can't change it.
  city: z.string().trim().max(255, "City must be 255 characters or fewer."),
  timeWindow: z
    .string()
    .trim()
    .max(50, "Time must be 50 characters or fewer."),
  mapUrl: optionalUrl,
  notes: z.string().trim().max(1000, "Notes must be 1,000 characters or fewer."),
})

export const newWaypointSchema = waypointSchema.extend({
  city: waypointSchema.shape.city.min(1, "Enter the city or town."),
})

export type ItineraryValues = z.infer<typeof itinerarySchema>
export type WaypointValues = z.infer<typeof waypointSchema>
