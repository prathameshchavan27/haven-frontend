import * as React from "react"
import { TentTreeIcon } from "lucide-react"
import { useLocation, useNavigate } from "react-router-dom"

import { PageScene } from "@/components/illustrations/page-scenes"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { useAuth } from "../hooks/auth-context"
import { LoginForm } from "./login-form"
import { AUTH_PARAM, type AuthView, type RedirectState } from "./route-guards"
import { SignupForm } from "./signup-form"

const copy: Record<AuthView, { title: string; description: string }> = {
  login: {
    title: "Welcome back",
    description: "Log in to plan trips, join pools and keep your itineraries in one place.",
  },
  signup: {
    title: "Create your account",
    description: "Join Haven to plan trips, share rides and meet fellow travellers.",
  },
}

function readView(search: string): AuthView | null {
  const value = new URLSearchParams(search).get(AUTH_PARAM)
  return value === "login" || value === "signup" ? value : null
}

/**
 * Login and signup, over whatever page the guest is on. Opened by
 * `?auth=login` or `?auth=signup`, so links, redirects and Back all work.
 */
export function AuthDialog() {
  const { status } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const urlView = readView(location.search)
  const open = urlView !== null && status === "unauthenticated"

  // Kept while the dialog animates closed, so its content doesn't jump.
  const [view, setView] = React.useState<AuthView>(urlView ?? "login")
  const [afterSignup, setAfterSignup] = React.useState<{ email: string } | null>(null)
  if (urlView && urlView !== view) {
    setView(urlView)
    setAfterSignup(null)
  }

  const from = (location.state as RedirectState | null)?.from

  function withView(next: AuthView | null) {
    const search = new URLSearchParams(location.search)
    if (next) search.set(AUTH_PARAM, next)
    else search.delete(AUTH_PARAM)
    const query = search.toString()
    return { pathname: location.pathname, search: query ? `?${query}` : "", hash: location.hash }
  }

  function close() {
    // `from` only matters while logging in; drop it with the dialog.
    navigate(withView(null), { replace: true })
  }

  function handleLoggedIn() {
    if (from) navigate(from, { replace: true })
    else close()
  }

  function switchTo(next: AuthView) {
    navigate(withView(next), { replace: true, state: location.state })
  }

  function handleNeedsLogin(email: string) {
    setAfterSignup({ email })
    switchTo("login")
  }

  const shown = copy[view]

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div aria-hidden className="relative h-28 overflow-hidden bg-secondary-subtle">
          <PageScene scene={view === "login" ? "lodge" : "trails"} className="absolute inset-0 size-full" />
          <span className="absolute bottom-3 left-6 flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <TentTreeIcon className="size-6" />
          </span>
        </div>

        <div className="space-y-6 p-6">
          <DialogHeader>
            <DialogTitle className="type-section-title">{shown.title}</DialogTitle>
            <DialogDescription>{shown.description}</DialogDescription>
          </DialogHeader>

          {view === "login" ? (
            <LoginForm
              key={afterSignup?.email ?? "login"}
              defaultEmail={afterSignup?.email}
              notice={afterSignup ? "Your account is ready. Log in to continue." : undefined}
              onLoggedIn={handleLoggedIn}
            />
          ) : (
            <SignupForm onLoggedIn={handleLoggedIn} onNeedsLogin={handleNeedsLogin} />
          )}

          <p className="text-center text-sm text-muted-foreground">
            {view === "login" ? "New to Haven?" : "Already have an account?"}{" "}
            <Button
              variant="link"
              className="h-auto p-0 font-medium"
              onClick={() => switchTo(view === "login" ? "signup" : "login")}
            >
              {view === "login" ? "Create an account" : "Log in"}
            </Button>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
