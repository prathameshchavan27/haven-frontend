import { Outlet } from "react-router-dom"

import { AuthDialog } from "@/features/auth/components/auth-dialog"

/** Wraps every page, so the login dialog can open over any of them. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <AuthDialog />
    </>
  )
}
