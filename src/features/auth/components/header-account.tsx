import { LogInIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"

import { useAuth } from "../hooks/auth-context"
import { AccountMenu } from "./account-menu"
import { useAuthLink } from "./route-guards"

/** The account menu when signed in, otherwise buttons that open the login dialog. */
export function HeaderAccount() {
  const { status } = useAuth()
  const login = useAuthLink("login")
  const signup = useAuthLink("signup")

  if (status === "authenticated") return <AccountMenu />
  if (status === "loading") return null
  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost">
        <Link to={login.to} state={login.state}>
          <LogInIcon aria-hidden />
          Log in
        </Link>
      </Button>
      <Button asChild className="hidden sm:inline-flex">
        <Link to={signup.to} state={signup.state}>
          Sign up
        </Link>
      </Button>
    </div>
  )
}
