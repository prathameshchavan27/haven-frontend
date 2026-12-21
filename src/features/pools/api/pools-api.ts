import { assertResponse, getErrorStatus } from "@/lib/api-error"
import { apiClient } from "@/lib/axios"

import type {
  CreatePoolRequest,
  JoinPoolResponse,
  Page,
  Pool,
  PoolFilters,
  PoolMember,
  UpdatePoolRequest,
} from "../types"

// Bodies are checked because a failed request can come back as an empty 200
// (an unknown pool ID does exactly that).
const isPool = (data: Pool) => Boolean(data.externalId)

export const poolsApi = {
  list: ({ type, status, page }: PoolFilters, size: number) =>
    apiClient
      .get<Page<Pool>>("/v1/pools", {
        params: { type, status, page, size, sort: "createdAt,desc" },
      })
      .then((response) =>
        assertResponse(response.data, (data) => Array.isArray(data.content))
      ),

  get: (poolId: string) =>
    apiClient
      .get<Pool>(`/v1/pools/${poolId}`)
      .then((response) => assertResponse(response.data, isPool)),

  create: (body: CreatePoolRequest) =>
    apiClient
      .post<Pool>("/v1/pools", body)
      .then((response) => assertResponse(response.data, isPool)),

  /** Organiser only; see UpdatePoolRequest. */
  update: (poolId: string, body: UpdatePoolRequest) =>
    apiClient
      .patch<Pool>(`/v1/pools/${poolId}`, body)
      .then((response) => assertResponse(response.data, isPool)),

  join: (poolId: string, requestedSeats: number) =>
    apiClient
      .post<JoinPoolResponse>(`/v1/pools/${poolId}/join`, { requestedSeats })
      .then((response) =>
        assertResponse(response.data, (data) => Boolean(data.poolMemberExternalId))
      ),

  /** Organiser only; anyone else gets a 403. */
  listMembers: (poolId: string) =>
    apiClient
      .get<PoolMember[]>(`/v1/pools/${poolId}/members`)
      .then((response) => assertResponse(response.data, (data) => Array.isArray(data))),

  /** The current user's membership, or null when they haven't asked to join. */
  getMyMembership: (poolId: string) =>
    apiClient
      .get<PoolMember>(`/v1/pools/${poolId}/members/me`)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId)))
      .catch((error: unknown) => {
        if (getErrorStatus(error) === 404) return null
        throw error
      }),

  approveMember: (memberId: string) =>
    apiClient
      .patch<string>(`/v1/pool-members/${memberId}/approve`)
      .then((response) =>
        assertResponse(response.data, (data) => typeof data === "string" && data.length > 0)
      ),

  /** Organiser only. Declines a pending request. */
  rejectMember: (memberId: string) =>
    apiClient
      .patch<string>(`/v1/pool-members/${memberId}/reject`)
      .then((response) =>
        assertResponse(response.data, (data) => typeof data === "string" && data.length > 0)
      ),

  // Organiser only. The pool is refetched afterwards, so the body isn't used.
  lockPool: (poolId: string) => apiClient.post(`/v1/pools/${poolId}/lock`).then(() => undefined),
  departPool: (poolId: string) => apiClient.post(`/v1/pools/${poolId}/depart`).then(() => undefined),
  cancelPool: (poolId: string) => apiClient.post(`/v1/pools/${poolId}/cancel`).then(() => undefined),

  cancelMembership: (memberId: string) =>
    apiClient
      .patch<string>(`/v1/pool-members/${memberId}/cancel`)
      .then((response) =>
        assertResponse(response.data, (data) => typeof data === "string" && data.length > 0)
      ),
}
