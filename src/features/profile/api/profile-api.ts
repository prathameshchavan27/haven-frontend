import type { UserProfile } from "@/features/auth/types"
import { assertResponse } from "@/lib/api-error"
import { apiClient } from "@/lib/axios"

import type { CompleteProfileRequest } from "../types"

export const profileApi = {
  /** Replaces hometown, region and tags; also used to edit them later. */
  completeProfile: (body: CompleteProfileRequest) =>
    apiClient
      .put<UserProfile>("/v1/users/complete-profile", body)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),
}
