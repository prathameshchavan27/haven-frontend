// Shapes of the /v1/users/complete-profile endpoint in haven-api-docs.json.
// The response is the same UserProfile that /v1/users/profile returns.

import type { Gender } from "../genders"
import type { TravelTag } from "../travel-tags"

export interface CompleteProfileRequest {
  hometown: string
  stateId: number
  travelTags: TravelTag[]
  gender?: Gender
}
