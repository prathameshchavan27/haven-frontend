import { assertResponse } from "@/lib/api-error"
import { apiClient } from "@/lib/axios"

import type { Pool } from "@/features/pools/types"

import type { Hostel, HostelRequest } from "../types"

export const hostelsApi = {
  /** Currently only the caller's own hostels; the backend filters by owner. */
  list: () =>
    apiClient
      .get<Hostel[]>("/v1/hostels")
      .then((response) => assertResponse(response.data, (data) => Array.isArray(data))),

  get: (hostelId: string) =>
    apiClient
      .get<Hostel>(`/v1/hostels/${hostelId}`)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),

  create: (body: HostelRequest) =>
    apiClient
      .post<Hostel>("/v1/hostels", body)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),

  update: (hostelId: string, body: Partial<HostelRequest>) =>
    apiClient
      .patch<Hostel>(`/v1/hostels/${hostelId}`, body)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),

  /** Every pool at the hostel in one unpaged list. Public, like the board. */
  listPools: (hostelId: string) =>
    apiClient
      .get<Pool[]>(`/v1/hostels/${hostelId}/pools`)
      .then((response) => assertResponse(response.data, (data) => Array.isArray(data))),

  /** The hostel behind a QR board. Works without logging in. */
  getBoard: (qrSlugKey: string) =>
    apiClient
      .get<Hostel>(`/v1/hostels/boards/${encodeURIComponent(qrSlugKey)}`)
      .then((response) => assertResponse(response.data, (data) => Boolean(data.externalId))),
}
