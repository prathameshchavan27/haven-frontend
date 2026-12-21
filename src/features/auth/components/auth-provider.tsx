import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { onSessionExpired, refreshAccessToken, setAccessToken } from "@/lib/axios"

import { authApi } from "../api/auth-api"
import {
  AuthContext,
  type AuthContextValue,
  type AuthState,
} from "../hooks/auth-context"
import type { LoginRequest, SignupRequest, UserProfile } from "../types"

/*
 * Marks that this browser logged in and hasn't logged out, so a reload knows
 * to restore the session from the refresh cookie. It also works around the
 * backend's logout, which clears the cookie on path "/" while login sets it on
 * "/api/v1/auth", leaving the cookie valid after logout.
 */
const SESSION_KEY = "haven.session"

function hasSession() {
  try {
    return localStorage.getItem(SESSION_KEY) === "1"
  } catch {
    return false
  }
}

function rememberSession(active: boolean) {
  try {
    if (active) localStorage.setItem(SESSION_KEY, "1")
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // Storage is unavailable; the session just won't survive a reload.
  }
}

const signedOut: AuthState = { status: "unauthenticated", user: null }

/*
 * One restore at a time, shared by every caller. StrictMode runs effects twice
 * in development; without this each run would fetch the profile.
 */
let restoreRequest: Promise<UserProfile | null> | null = null

function restoreSession() {
  restoreRequest ??= refreshAccessToken()
    .then((token) => (token ? authApi.getProfile() : null))
    .finally(() => {
      restoreRequest = null
    })
  return restoreRequest
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = React.useState<AuthState>(() =>
    hasSession() ? { status: "loading", user: null } : signedOut
  )

  const clearSession = React.useCallback(() => {
    setAccessToken(null)
    queryClient.clear()
    setState(signedOut)
  }, [queryClient])

  const endSession = React.useCallback(() => {
    rememberSession(false)
    clearSession()
  }, [clearSession])

  // Restore the session after a reload.
  React.useEffect(() => {
    if (!hasSession()) return
    let cancelled = false

    restoreSession()
      .then((user) => {
        if (cancelled) return
        if (user) setState({ status: "authenticated", user })
        else endSession()
      })
      .catch(() => {
        // Network or server error: show the login page but keep the marker,
        // so the next reload tries again.
        if (!cancelled) clearSession()
      })

    return () => {
      cancelled = true
    }
  }, [clearSession, endSession])

  React.useEffect(
    () =>
      onSessionExpired(() => {
        endSession()
        toast.error("Your session has expired. Please log in again.")
      }),
    [endSession]
  )

  // Logging out in one tab logs out the others.
  React.useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === SESSION_KEY && event.newValue === null) {
        clearSession()
      }
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [clearSession])

  const login = React.useCallback(async (credentials: LoginRequest) => {
    const { accessToken } = await authApi.login(credentials)
    setAccessToken(accessToken)
    try {
      const user = await authApi.getProfile()
      rememberSession(true)
      // Guests may have browsed; some answers (hostels, pool members) differ once signed in.
      queryClient.clear()
      setState({ status: "authenticated", user })
    } catch (error) {
      setAccessToken(null)
      throw error
    }
  }, [queryClient])

  const signup = React.useCallback(async (details: SignupRequest) => {
    await authApi.signup(details)
  }, [])

  const logout = React.useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // The backend keeps no session state, so logging out locally is enough.
    } finally {
      endSession()
    }
  }, [endSession])

  const updateUser = React.useCallback((user: UserProfile) => {
    setState((current) =>
      current.status === "authenticated" ? { status: "authenticated", user } : current
    )
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({ ...state, login, signup, logout, updateUser }),
    [state, login, signup, logout, updateUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
