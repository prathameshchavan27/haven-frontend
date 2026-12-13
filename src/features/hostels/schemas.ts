import { z } from "zod"

// The backend doesn't validate requests and the column lengths aren't in the
// API docs, so 255 assumes the JPA varchar default.

export const hostelSchema = z.object({
  hostelName: z
    .string()
    .trim()
    .min(1, "Enter the hostel's name.")
    .max(255, "Name must be 255 characters or fewer."),
  cityLocation: z
    .string()
    .trim()
    .min(1, "Enter the city or town.")
    .max(255, "City must be 255 characters or fewer."),
})

export type HostelValues = z.infer<typeof hostelSchema>
