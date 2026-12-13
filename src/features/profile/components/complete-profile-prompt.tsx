import { UserRoundPenIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/auth-context"

/** Nudges a signed-in user with an incomplete profile towards /profile. */
export function CompleteProfilePrompt() {
  const { user } = useAuth()
  if (!user || user.isProfileComplete) return null

  return (
    <Alert variant="info">
      <UserRoundPenIcon aria-hidden />
      <AlertTitle>Your profile isn't finished</AlertTitle>
      <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span>Tell travellers where you're from and how you like to travel.</span>
        <Button asChild variant="outline" className="shrink-0">
          <Link to="/profile">Complete profile</Link>
        </Button>
      </AlertDescription>
    </Alert>
  )
}
