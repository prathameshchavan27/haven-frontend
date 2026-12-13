import { BedDoubleIcon, CarIcon, HomeIcon, RouteIcon } from "lucide-react"
import { Outlet } from "react-router-dom"

import { AppHeader, type NavItem } from "@/components/layout/app-header"
import { AccountMenu } from "@/features/auth/components/account-menu"

const navItems: NavItem[] = [
  { label: "Home", to: "/", icon: HomeIcon },
  { label: "Itineraries", to: "/itineraries", icon: RouteIcon },
  { label: "Pools", to: "/pools", icon: CarIcon },
  { label: "Hostels", to: "/hostels", icon: BedDoubleIcon },
]

/** Shell for every signed-in page. */
export function ProtectedLayout() {
  return (
    <>
      <AppHeader items={navItems} actions={<AccountMenu />} />
      <main className="py-6 md:py-8">
        <Outlet />
      </main>
    </>
  )
}
