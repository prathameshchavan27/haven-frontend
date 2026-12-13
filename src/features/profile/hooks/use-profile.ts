import { useMutation } from "@tanstack/react-query"

import { useAuth } from "@/features/auth/hooks/auth-context"

import { profileApi } from "../api/profile-api"

/** Saves the profile and swaps the signed-in user for the saved one. */
export function useCompleteProfile() {
  const { updateUser } = useAuth()
  return useMutation({
    mutationFn: profileApi.completeProfile,
    onSuccess: updateUser,
  })
}
