import { z } from "zod"

// The backend checks only required fields, email format and an 8-character
// password minimum; the rest come from its columns: email varchar(100),
// username varchar(50). bcrypt ignores bytes past 72.

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(100, "Email must be 100 characters or fewer.")
  .pipe(z.email("Enter a valid email address, like name@example.com."))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
})

export const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters.")
    .max(50, "Username must be 50 characters or fewer."),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
})

export type LoginValues = z.infer<typeof loginSchema>
export type SignupValues = z.infer<typeof signupSchema>
