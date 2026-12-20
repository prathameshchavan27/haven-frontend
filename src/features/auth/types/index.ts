import type { Gender } from "@/features/profile/genders"

// Shapes of the /v1/auth and /v1/users/profile endpoints in haven-api-docs.json.

export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  email: string
  password: string
  username: string
}

export interface LoginResponse {
  externalId: string
  accessToken: string
  /** Also set as an HttpOnly cookie; the client never stores this copy. */
  refreshToken: string
}

export interface SignupResponse {
  externalId: string
  email: string
  username: string
}

export interface UserProfile {
  externalId: string
  username: string
  hometown: string | null
  stateName: string | null
  countryName: string | null
  countryIso: string | null
  isProfileComplete: boolean
  travelTags: string[]
  /** Optional; null until the user picks one. Missing from older backends. */
  gender?: Gender | null
}
