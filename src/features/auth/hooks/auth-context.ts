import * as React from "react"

import type { LoginRequest, SignupRequest, UserProfile } from "../types"

export type AuthState =
  | { status: "loading"; user: null }
  | { status: "authenticated"; user: UserProfile }
  | { status: "unauthenticated"; user: null }

export type AuthContextValue = AuthState & {
  login: (credentials: LoginRequest) => Promise<void>
  /** Creates the account only; the backend doesn't log the user in. */
  signup: (details: SignupRequest) => Promise<void>
  logout: () => Promise<void>
  /** Replaces the signed-in user, e.g. after they edit their profile. */
  updateUser: (user: UserProfile) => void
}

export const AuthContext = React.createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.")
  }
  return context
}
