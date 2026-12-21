import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { UnexpectedResponseError, getErrorStatus } from "@/lib/api-error"

import { poolsApi } from "../api/pools-api"
import type { PoolFilters, UpdatePoolRequest } from "../types"

export const POOL_PAGE_SIZE = 9

export const poolKeys = {
  all: ["pools"] as const,
  lists: () => [...poolKeys.all, "list"] as const,
  list: (filters: PoolFilters) => [...poolKeys.lists(), filters] as const,
  detail: (poolId: string) => [...poolKeys.all, "detail", poolId] as const,
  members: (poolId: string) => [...poolKeys.detail(poolId), "members"] as const,
  myMembership: (poolId: string) => [...poolKeys.detail(poolId), "me"] as const,
}

export function usePools(filters: PoolFilters) {
  return useQuery({
    queryKey: poolKeys.list(filters),
    queryFn: () => poolsApi.list(filters, POOL_PAGE_SIZE),
    // Keeps the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}

/** An unknown pool used to come back as an empty 200; treat both as not found. */
export function isPoolNotFound(error: unknown) {
  return getErrorStatus(error) === 404 || error instanceof UnexpectedResponseError
}

export function usePool(poolId: string) {
  return useQuery({
    queryKey: poolKeys.detail(poolId),
    queryFn: () => poolsApi.get(poolId),
    retry: (count, error) => !isPoolNotFound(error) && count < 1,
  })
}

/** Everyone who asked to join, including the organiser. Organiser only. */
export function usePoolMembers(poolId: string, { enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: poolKeys.members(poolId),
    queryFn: () => poolsApi.listMembers(poolId),
    enabled,
  })
}

/** The current user's request to join, or null. */
export function useMyMembership(poolId: string, { enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: poolKeys.myMembership(poolId),
    queryFn: () => poolsApi.getMyMembership(poolId),
    enabled,
  })
}

export function useCreatePool() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: poolsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: poolKeys.lists() }),
  })
}

/** Refreshes the pool (seats, status), its members and the lists. */
function useInvalidatePool(poolId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: poolKeys.detail(poolId) }),
      queryClient.invalidateQueries({ queryKey: poolKeys.lists() }),
    ])
}

export function useJoinPool(poolId: string) {
  const invalidate = useInvalidatePool(poolId)
  return useMutation({
    mutationFn: (requestedSeats: number) => poolsApi.join(poolId, requestedSeats),
    onSettled: invalidate,
  })
}

export function useCancelMembership(poolId: string) {
  const invalidate = useInvalidatePool(poolId)
  return useMutation({
    mutationFn: poolsApi.cancelMembership,
    onSettled: invalidate,
  })
}

export function useApproveMember(poolId: string) {
  const invalidate = useInvalidatePool(poolId)
  return useMutation({
    mutationFn: poolsApi.approveMember,
    onSettled: invalidate,
  })
}

export function useRejectMember(poolId: string) {
  const invalidate = useInvalidatePool(poolId)
  return useMutation({
    mutationFn: poolsApi.rejectMember,
    onSettled: invalidate,
  })
}

export type PoolTransition = "lock" | "depart" | "cancel"

const transitions = {
  lock: poolsApi.lockPool,
  depart: poolsApi.departPool,
  cancel: poolsApi.cancelPool,
} satisfies Record<PoolTransition, (poolId: string) => Promise<void>>

/** Moves the pool through its lifecycle. Organiser only. */
export function usePoolTransition(poolId: string) {
  const invalidate = useInvalidatePool(poolId)
  return useMutation({
    mutationFn: (transition: PoolTransition) => transitions[transition](poolId),
    onSettled: invalidate,
  })
}

/** Saves the organiser's edits and shows the saved pool straight away. */
export function useUpdatePool(poolId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdatePoolRequest) => poolsApi.update(poolId, body),
    onSuccess: (pool) => {
      queryClient.setQueryData(poolKeys.detail(poolId), pool)
      return queryClient.invalidateQueries({ queryKey: poolKeys.lists() })
    },
  })
}
