import { assertResponse } from "@/lib/api-error"
import { apiClient } from "@/lib/axios"

import type {
  ItineraryDetails,
  ItineraryRequest,
  ItinerarySummary,
  Waypoint,
  WaypointRequest,
} from "../types"

const base = "/v1/itineraries"

// Every call checks its body: a failed request can come back as an empty 200.
const isList = (data: unknown) => Array.isArray(data)
const isSummary = (data: ItinerarySummary) => Boolean(data.itineraryExternalId)
const isDetails = (data: ItineraryDetails) =>
  Boolean(data.externalId) && Array.isArray(data.days)
/** Day and waypoint writes answer with a confirmation sentence. */
const isConfirmation = (data: string) => typeof data === "string" && data.length > 0

export const itinerariesApi = {
  /** Public itineraries plus the current user's private ones. */
  list: () =>
    apiClient
      .get<ItinerarySummary[]>(base)
      .then((response) => assertResponse(response.data, isList)),

  /** Public itineraries plus the caller's own private ones (filtered again client-side). */
  listByState: (stateId: number) =>
    apiClient
      .get<ItinerarySummary[]>(`${base}/state/${stateId}`)
      .then((response) => assertResponse(response.data, isList)),

  get: (itineraryId: string) =>
    apiClient
      .get<ItineraryDetails>(`${base}/${itineraryId}`)
      .then((response) => assertResponse(response.data, isDetails)),

  create: (body: ItineraryRequest) =>
    apiClient
      .post<ItinerarySummary>(base, body)
      .then((response) => assertResponse(response.data, isSummary)),

  update: (itineraryId: string, body: ItineraryRequest) =>
    apiClient
      .patch<ItinerarySummary>(`${base}/${itineraryId}`, body)
      .then((response) => assertResponse(response.data, isSummary)),

  clone: (itineraryId: string) =>
    apiClient
      .post<ItineraryDetails>(`${base}/${itineraryId}/clone`)
      .then((response) => assertResponse(response.data, isDetails)),

  addDay: (itineraryId: string) =>
    apiClient
      .post<string>(`${base}/${itineraryId}/days`)
      .then((response) => assertResponse(response.data, isConfirmation)),

  deleteDay: (dayId: string) =>
    apiClient
      .delete<string>(`${base}/days/${dayId}`)
      .then((response) => assertResponse(response.data, isConfirmation)),

  addWaypoint: (dayId: string, body: WaypointRequest) =>
    apiClient
      .post<string>(`${base}/days/${dayId}/waypoints`, body)
      .then((response) => assertResponse(response.data, isConfirmation)),

  updateWaypoint: (waypointId: string, body: WaypointRequest) =>
    apiClient
      .patch<string>(`${base}/days/waypoints/${waypointId}`, body)
      .then((response) => assertResponse(response.data, isConfirmation)),

  /**
   * Stops in a region. A stop takes its itinerary's region when it's added.
   * The response has no itinerary info, and includes stops from private
   * itineraries.
   */
  listWaypointsByState: (stateId: number) =>
    apiClient
      .get<Waypoint[]>(`${base}/waypoints/state/${stateId}`)
      .then((response) => assertResponse(response.data, isList)),

  deleteWaypoint: (waypointId: string) =>
    apiClient
      .delete<string>(`${base}/days/waypoints/${waypointId}`)
      .then((response) => assertResponse(response.data, isConfirmation)),
}
