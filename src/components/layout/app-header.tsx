import * as React from "react"
import { MenuIcon, TentTreeIcon, XIcon, type LucideIcon } from "lucide-react"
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
          "group/nav relative flex h-(--control-height) items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring",
          // The underline grows in from the centre on the active item.
          "after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:origin-center after:rounded-full after:bg-primary after:transition-transform after:duration-300 after:ease-out",
          isActive
            ? "bg-secondary-subtle text-primary after:scale-x-100"
            : "text-muted-foreground after:scale-x-0 hover:bg-muted hover:text-foreground",
          className
        )
      }
    >
      {Icon && (
        <Icon
          aria-hidden
          className="size-5 shrink-0 transition-transform duration-300 ease-out group-hover/nav:-translate-y-0.5 group-hover/nav:scale-110"
        />
      )}
      {item.label}
    </NavLink>
  )
}

function DefaultBrand() {
  return (
    <span className="group/brand inline-flex items-center gap-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-300 ease-out group-hover/brand:-rotate-6 group-hover/brand:scale-105">
        <TentTreeIcon aria-hidden className="size-5" />
      </span>
      Haven
    </span>
  )
}

export function AppHeader({ items, brand = <DefaultBrand />, actions }: AppHeaderProps) {
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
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
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md transition-shadow duration-300",
        scrolled && "shadow-md"
      )}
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
              <span key={open ? "close" : "open"} className="animate-in duration-200 spin-in-90 fade-in-0">
                {open ? <XIcon /> : <MenuIcon />}
              </span>
            </Button>
          )}
        </div>
      </PageContainer>

      {hasNav && (
        <nav
          id={menuId}
          aria-label="Main"
          hidden={!open}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--nav-height))] animate-in overflow-y-auto border-y border-border bg-surface shadow-md duration-200 fade-in-0 slide-in-from-top-2 md:hidden"
        >
          <PageContainer>
            <ul className="stagger-children space-y-1 py-3">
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
