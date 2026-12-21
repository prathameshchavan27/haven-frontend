import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query"

import { UnexpectedResponseError, getErrorStatus } from "@/lib/api-error"

import { hostelsApi } from "../api/hostels-api"
import type { Hostel, HostelRequest } from "../types"

export const hostelKeys = {
  all: ["hostels"] as const,
  list: () => [...hostelKeys.all, "list"] as const,
  detail: (hostelId: string) => [...hostelKeys.all, "detail", hostelId] as const,
  pools: (hostelId: string) => [...hostelKeys.detail(hostelId), "pools"] as const,
  board: (qrSlugKey: string) => [...hostelKeys.all, "board", qrSlugKey] as const,
}

// Hostel names and cities rarely change within a session.
const hostelOptions = { staleTime: 10 * 60 * 1000 } as const

export function useHostels({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: hostelKeys.list(),
    queryFn: hostelsApi.list,
    select: (hostels: Hostel[]) =>
      [...hostels].sort(
        (a, b) =>
          a.hostelName.localeCompare(b.hostelName) || a.cityLocation.localeCompare(b.cityLocation)
      ),
    ...hostelOptions,
  })
}

/** An unknown hostel may also come back as an empty 200; treat both as not found. */
export function isHostelNotFound(error: unknown) {
  return getErrorStatus(error) === 404 || error instanceof UnexpectedResponseError
}

const retryUnlessNotFound = (count: number, error: unknown) =>
  !isHostelNotFound(error) && count < 1

export function useHostel(hostelId: string | null | undefined) {
  return useQuery({
    queryKey: hostelKeys.detail(hostelId ?? ""),
    queryFn: () => hostelsApi.get(hostelId!),
    enabled: Boolean(hostelId),
    retry: retryUnlessNotFound,
    ...hostelOptions,
  })
}

export function useHostelBoard(qrSlugKey: string) {
  return useQuery({
    queryKey: hostelKeys.board(qrSlugKey),
    queryFn: () => hostelsApi.getBoard(qrSlugKey),
    retry: retryUnlessNotFound,
    ...hostelOptions,
  })
}

/** Pools change often, so these aren't kept fresh as long as hostel details. */
export function useHostelPools(hostelId: string | undefined) {
  return useQuery({
    queryKey: hostelKeys.pools(hostelId ?? ""),
    queryFn: () => hostelsApi.listPools(hostelId!),
    enabled: Boolean(hostelId),
  })
}

export function useCreateHostel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: hostelsApi.create,
    onSuccess: (hostel) => {
      queryClient.setQueryData(hostelKeys.detail(hostel.externalId), hostel)
      return queryClient.invalidateQueries({ queryKey: hostelKeys.list() })
    },
  })
}

export function useUpdateHostel(hostelId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<HostelRequest>) => hostelsApi.update(hostelId, body),
    onSuccess: (hostel) => {
      queryClient.setQueryData(hostelKeys.detail(hostelId), hostel)
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: hostelKeys.list() }),
        queryClient.invalidateQueries({ queryKey: hostelKeys.board(hostel.qrSlugKey) }),
      ])
    },
  })
}

/** Looks up several hostels at once, e.g. for a page of pool cards. */
export function useHostelMap(hostelIds: (string | null | undefined)[]) {
  const ids = [...new Set(hostelIds.filter((id): id is string => Boolean(id)))]
  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: hostelKeys.detail(id),
      queryFn: () => hostelsApi.get(id),
      ...hostelOptions,
    })),
  })

  const map = new Map<string, Hostel>()
  queries.forEach((query) => {
    if (query.data) map.set(query.data.externalId, query.data)
  })
  return map
}
