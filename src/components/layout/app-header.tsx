import * as React from "react"
import { MenuIcon, XIcon, type LucideIcon } from "lucide-react"
import { Link, NavLink } from "react-router-dom"

import { PageContainer } from "@/components/layout/page-container"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface NavItem {
  label: string
  to: string
  icon?: LucideIcon
}

interface AppHeaderProps {
  items: NavItem[]
  /** Replace with the Haven logo when it is available. */
  brand?: React.ReactNode
  /** Always visible, e.g. an account menu or a sign-in button. */
  actions?: React.ReactNode
}

function NavItemLink({
  item,
  onClick,
  className,
}: {
  item: NavItem
  onClick?: () => void
  className?: string
}) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex h-(--control-height) items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "bg-secondary-subtle text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          className
        )
      }
    >
      {Icon && <Icon aria-hidden className="size-5 shrink-0" />}
      {item.label}
    </NavLink>
  )
}

export function AppHeader({ items, brand = "Haven", actions }: AppHeaderProps) {
  const [open, setOpen] = React.useState(false)
  const menuId = React.useId()
  const toggleRef = React.useRef<HTMLButtonElement>(null)
  const hasNav = items.length > 0

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && open) {
      setOpen(false)
      toggleRef.current?.focus()
    }
  }

  return (
    <header
      onKeyDown={handleKeyDown}
      className="sticky top-0 z-40 border-b border-border bg-surface"
    >
      <PageContainer className="flex h-(--nav-height) items-center gap-6">
        <Link
          to="/"
          className="rounded-md text-xl font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          {brand}
        </Link>

        {hasNav && (
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {items.map((item) => (
                <li key={item.to}>
                  <NavItemLink item={item} />
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-2">
          {actions}
          {hasNav && (
            <Button
              ref={toggleRef}
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen(!open)}
            >
              {open ? <XIcon /> : <MenuIcon />}
            </Button>
          )}
        </div>
      </PageContainer>

      {hasNav && (
        <nav
          id={menuId}
          aria-label="Main"
          hidden={!open}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--nav-height))] overflow-y-auto border-y border-border bg-surface shadow-md md:hidden"
        >
          <PageContainer>
            <ul className="space-y-1 py-3">
              {items.map((item) => (
                <li key={item.to}>
                  <NavItemLink
                    item={item}
                    onClick={() => setOpen(false)}
                    className="h-(--control-height-lg) text-base"
                  />
                </li>
              ))}
            </ul>
          </PageContainer>
        </nav>
      )}
    </header>
  )
}
