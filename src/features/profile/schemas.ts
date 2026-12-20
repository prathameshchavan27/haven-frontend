import { z } from "zod"

import { genderValues } from "./genders"
import { travelTagValues } from "./travel-tags"

// The backend doesn't validate requests and the hometown column's length
// isn't in the API docs, so 255 assumes the JPA varchar default.

export const profileSchema = z.object({
  hometown: z
    .string()
    .trim()
    .min(1, "Enter your hometown.")
    .max(255, "Hometown must be 255 characters or fewer."),
  stateId: z.number({ error: "Choose your home region." }).int(),
  travelTags: z
    .array(z.enum(travelTagValues))
    .min(1, "Pick at least one tag that describes how you travel."),
  gender: z.enum(genderValues).optional(),
})

export type ProfileValues = z.infer<typeof profileSchema>
