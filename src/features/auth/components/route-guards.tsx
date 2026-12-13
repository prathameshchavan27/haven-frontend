import { Navigate, Outlet, useLocation, type Location } from "react-router-dom"

import { Spinner } from "@/components/ui/spinner"

import { useAuth } from "../hooks/auth-context"

export interface RedirectState {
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

/** Renders child routes only for logged-in users. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") return <SessionCheck />
  if (status === "unauthenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location } satisfies RedirectState}
      />
    )
  }
  return <Outlet />
}

/** Login and signup: sends logged-in users back where they came from. */
export function PublicOnlyRoute() {
  const { status } = useAuth()
  const location = useLocation()
  const from = (location.state as RedirectState | null)?.from

  if (status === "loading") return <SessionCheck />
  if (status === "authenticated") {
    return <Navigate to={from ?? "/"} replace />
  }
  return <Outlet />
}
