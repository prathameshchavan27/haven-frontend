import { assertResponse } from "@/lib/api-error"
import { apiClient } from "@/lib/axios"

import type {
  LoginRequest,
  LoginResponse,
  SignupRequest,
  SignupResponse,
  UserProfile,
} from "../types"

// Bodies are checked because a failed request can come back as an empty 200.
export const authApi = {
  login: (body: LoginRequest) =>
    apiClient
      .post<LoginResponse>("/v1/auth/login", body)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.accessToken))),

  signup: (body: SignupRequest) =>
    apiClient
      .post<SignupResponse>("/v1/auth/signup", body)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),

  logout: () => apiClient.post<string>("/v1/auth/logout"),

  getProfile: () =>
    apiClient
      .get<UserProfile>("/v1/users/profile")
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),
}
