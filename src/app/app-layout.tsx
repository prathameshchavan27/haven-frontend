import { BedDoubleIcon, CarIcon, HomeIcon, RouteIcon } from "lucide-react"
import { Outlet, useLocation } from "react-router-dom"

import { AppHeader, type NavItem } from "@/components/layout/app-header"
import { HeaderAccount } from "@/features/auth/components/header-account"

const navItems: NavItem[] = [
  { label: "Home", to: "/", icon: HomeIcon },
  { label: "Itineraries", to: "/itineraries", icon: RouteIcon },
  { label: "Pools", to: "/pools", icon: CarIcon },
  { label: "Hostels", to: "/hostels", icon: BedDoubleIcon },
]

/** Shell for every page except login, signup and the hostel QR board. */
export function AppLayout() {
  const { pathname } = useLocation()

  return (
    <>
      <AppHeader items={navItems} actions={<HeaderAccount />} />
      <main className="py-6 md:py-8">
        {/* Keyed by path so each page plays its entrance on navigation. */}
        <div key={pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>
    </>
  )
}
