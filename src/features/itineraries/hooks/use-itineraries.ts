import {
  useMutation,
  useQuery,
  useQueryClient,
  type MutationFunction,
} from "@tanstack/react-query"

import { useAuth } from "@/features/auth/hooks/auth-context"
import { getErrorStatus } from "@/lib/api-error"

import { itinerariesApi } from "../api/itineraries-api"
import { groupPlaces } from "../places"
import type {
  ItineraryDetails,
  ItineraryRequest,
  ItinerarySummary,
  Waypoint,
  WaypointRequest,
} from "../types"

export const itineraryKeys = {
  all: ["itineraries"] as const,
  lists: () => [...itineraryKeys.all, "list"] as const,
  list: (stateId?: number) => [...itineraryKeys.lists(), stateId ?? "all"] as const,
  detail: (itineraryId: string) =>
    [...itineraryKeys.all, "detail", itineraryId] as const,
  places: (stateId?: number) =>
    [...itineraryKeys.all, "places", ...(stateId === undefined ? [] : [stateId])] as const,
}

/** Stops in a region, merged into places. Idle until a region is chosen. */
export function usePlaces(stateId: number | undefined) {
  return useQuery({
    queryKey: itineraryKeys.places(stateId),
    queryFn: () => itinerariesApi.listWaypointsByState(stateId!),
    enabled: stateId !== undefined,
    select: groupPlaces,
  })
}

export function useItineraries(
  stateId?: number,
  { enabled = true }: { enabled?: boolean } = {}
) {
  const { user } = useAuth()

  return useQuery({
    enabled,
    queryKey: itineraryKeys.list(stateId),
    queryFn: () =>
      stateId === undefined
        ? itinerariesApi.list()
        : itinerariesApi.listByState(stateId),
    // The backend hides other people's private itineraries; kept as a fallback.
    select: (items: ItinerarySummary[]) =>
      items.filter(
        (item) =>
          item.visibility === "PUBLIC" ||
          item.creatorExternalId === user?.externalId
      ),
  })
}

export function useItinerary(itineraryId: string) {
  return useQuery({
    queryKey: itineraryKeys.detail(itineraryId),
    queryFn: () => itinerariesApi.get(itineraryId),
    retry: (count, error) => getErrorStatus(error) !== 404 && count < 1,
    select: sortDetails,
  })
}

/** Day numbers can repeat after a day is deleted, so position breaks ties. */
function sortDetails(details: ItineraryDetails): ItineraryDetails {
  return {
    ...details,
    days: details.days
      .map((day, index) => ({ day, index }))
      .sort((a, b) => a.day.dayNumber - b.day.dayNumber || a.index - b.index)
      .map(({ day }) => ({
        ...day,
        waypoints: [...day.waypoints].sort(
          (a, b) => a.sequencePosition - b.sequencePosition
        ),
      })),
  }
}

export function useCreateItinerary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: itinerariesApi.create,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: itineraryKeys.lists() }),
  })
}

export function useCloneItinerary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: itinerariesApi.clone,
    // The source's clone count changes too, so refresh everything.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: itineraryKeys.all }),
  })
}

/** A change to one itinerary; refreshes it and the lists when it settles. */
function useItineraryMutation<TVariables>(
  itineraryId: string,
  mutationFn: MutationFunction<unknown, TVariables>
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: itineraryKeys.detail(itineraryId),
        }),
        queryClient.invalidateQueries({ queryKey: itineraryKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: itineraryKeys.places() }),
      ]),
  })
}

export function useUpdateItinerary(itineraryId: string) {
  return useItineraryMutation(itineraryId, (body: ItineraryRequest) =>
    itinerariesApi.update(itineraryId, body)
  )
}

export function useAddDay(itineraryId: string) {
  return useItineraryMutation(itineraryId, () =>
    itinerariesApi.addDay(itineraryId)
  )
}

export function useDeleteDay(itineraryId: string) {
  return useItineraryMutation(itineraryId, itinerariesApi.deleteDay)
}

export type SaveWaypointVariables =
  | { mode: "add"; dayId: string; body: WaypointRequest }
  | { mode: "update"; waypointId: string; body: WaypointRequest }

export function useSaveWaypoint(itineraryId: string) {
  return useItineraryMutation(itineraryId, (variables: SaveWaypointVariables) =>
    variables.mode === "add"
      ? itinerariesApi.addWaypoint(variables.dayId, variables.body)
      : itinerariesApi.updateWaypoint(variables.waypointId, variables.body)
  )
}

export function useDeleteWaypoint(itineraryId: string) {
  return useItineraryMutation(itineraryId, itinerariesApi.deleteWaypoint)
}

export interface ReorderVariables {
  dayId: string
  /** The day's stops in their new order, still holding their old positions. */
  waypoints: Waypoint[]
}

/**
 * Renumbers a day's stops 1..n in the given order, moving them on screen
 * straight away. Only stops whose position changes are sent, since the
 * backend has no bulk reorder endpoint.
 */
export function useReorderWaypoints(itineraryId: string) {
  const queryClient = useQueryClient()
  const key = itineraryKeys.detail(itineraryId)

  return useMutation({
    mutationFn: ({ waypoints }: ReorderVariables) =>
      Promise.all(
        waypoints
          .map((waypoint, index) => ({ waypoint, position: index + 1 }))
          .filter(({ waypoint, position }) => waypoint.sequencePosition !== position)
          .map(({ waypoint, position }) =>
            itinerariesApi.updateWaypoint(waypoint.externalId, {
              sequencePosition: position,
            })
          )
      ),
    onMutate: async ({ dayId, waypoints }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ItineraryDetails>(key)
      queryClient.setQueryData<ItineraryDetails>(key, (details) =>
        details && {
          ...details,
          days: details.days.map((day) =>
            day.externalId === dayId
              ? {
                  ...day,
                  waypoints: waypoints.map((waypoint, index) => ({
                    ...waypoint,
                    sequencePosition: index + 1,
                  })),
                }
              : day
          ),
        }
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
