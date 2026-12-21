import { ArrowRightIcon, CarIcon, MountainIcon, RouteIcon, TentTreeIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useAuthLink } from "@/features/auth/components/route-guards"

function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5) return "Up late"
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

/** The welcome banner on the home page. Guests get no username. */
export function HomeHero({ username }: { username?: string }) {
  const guest = username === undefined
  const signup = useAuthLink("signup")

  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate animate-scale-in overflow-hidden rounded-2xl bg-primary px-6 py-10 text-primary-foreground shadow-lg sm:px-10 sm:py-12"
    >
      {/* Decorative shapes and icons; same palette, low opacity. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-16 -right-16 size-64 animate-drift rounded-full bg-primary-foreground/10" />
        <div className="absolute -bottom-24 left-1/3 size-72 animate-drift rounded-full bg-accent/20 [animation-delay:-8s]" />
        <MountainIcon className="absolute right-10 bottom-6 size-28 animate-float text-primary-foreground/10 sm:size-40" strokeWidth={1} />
        <RouteIcon className="absolute top-8 right-1/3 hidden size-10 animate-float text-primary-foreground/15 [animation-delay:-1.5s] sm:block" />
        <CarIcon className="absolute right-6 top-6 size-8 animate-float text-primary-foreground/15 [animation-delay:-3s]" />
      </div>

      <p className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1 text-sm font-medium">
        <TentTreeIcon aria-hidden className="size-4" />
        {greeting()}
      </p>
      <h1
        id="home-hero-title"
        className="mt-4 max-w-2xl animate-fade-up text-3xl font-semibold text-balance [--stagger-index:1] sm:text-4xl"
      >
        {guest ? "Welcome to Haven. Where to next?" : `Welcome back, ${username}. Where to next?`}
      </h1>
      <p className="mt-3 max-w-xl animate-fade-up text-base text-primary-foreground/80 [--stagger-index:2]">
        Plan a day-by-day trip, share a ride with people at your hostel, or join a
        group activity — all in one place.
      </p>
      <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [--stagger-index:3]">
        <Button asChild size="lg" variant="secondary" className="group/cta">
          <Link to={guest ? signup.to : "/itineraries/new"} state={guest ? signup.state : undefined}>
            {guest ? "Sign up free" : "Plan a trip"}
            <ArrowRightIcon
              aria-hidden
              className="transition-transform duration-300 group-hover/cta:translate-x-1"
            />
          </Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="ghost"
          className="text-primary-foreground hover:bg-primary-foreground/10"
        >
          <Link to="/pools">Find a pool</Link>
        </Button>
      </div>
    </section>
  )
}
