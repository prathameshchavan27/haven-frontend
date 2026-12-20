import { Navigate, Outlet, useLocation, type Location, type To } from "react-router-dom"

import { Spinner } from "@/components/ui/spinner"

import { useAuth } from "../hooks/auth-context"

export type AuthView = "login" | "signup"

/** The search parameter that opens the login or signup dialog. */
export const AUTH_PARAM = "auth"

export interface RedirectState {
  /** A login-only page the guest tried to open; shown after logging in. */
  from?: Location
}

function SessionCheck() {
  return (
    <div className="flex min-h-svh items-center justify-center gap-3 text-muted-foreground">
      <Spinner label="Checking your session" className="size-5" />
      <span aria-hidden className="text-sm">
        Loading…
      </span>
    </div>
  )
}

/** The current page with the login or signup dialog open over it. */
export function useAuthLink(view: AuthView = "login"): { to: To; state: unknown } {
  const location = useLocation()
  const search = new URLSearchParams(location.search)
  search.set(AUTH_PARAM, view)
  return {
    to: { pathname: location.pathname, search: `?${search}`, hash: location.hash },
    state: location.state,
  }
}

/**
 * Waits for a reload's session check before rendering pages anyone can open,
 * so they don't flash the logged-out view for a signed-in user.
 */
export function SessionReady() {
  const { status } = useAuth()
  if (status === "loading") return <SessionCheck />
  return <Outlet />
}

/**
 * Renders child routes only for logged-in users. Guests go home with the
 * login dialog open, and on to the page they wanted once logged in.
 */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") return <SessionCheck />
  if (status === "unauthenticated") {
    return (
      <Navigate
        to={{ pathname: "/", search: `?${AUTH_PARAM}=login` }}
        replace
        state={{ from: location } satisfies RedirectState}
      />
    )
  }
  return <Outlet />
}

/** Old /login and /signup links open the dialog instead. */
export function AuthRedirect({ view }: { view: AuthView }) {
  const location = useLocation()
  return (
    <Navigate
      to={{ pathname: "/", search: `?${AUTH_PARAM}=${view}` }}
      replace
      state={location.state}
    />
  )
}
