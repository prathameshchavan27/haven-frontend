import * as React from "react"
import { TentTreeIcon } from "lucide-react"
import { Link } from "react-router-dom"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"

interface AuthLayoutProps {
  title: string
  description: string
  footer: React.ReactNode
  children: React.ReactNode
}

export function AuthLayout({
  title,
  description,
  footer,
  children,
}: AuthLayoutProps) {
  return (
    <main className="relative isolate flex min-h-svh flex-col items-center overflow-hidden px-4 py-10 sm:justify-center sm:py-16">
      {/* Soft drifting shapes in the theme's subtle tones. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-24 size-80 animate-drift rounded-full bg-secondary-subtle blur-3xl" />
        <div className="absolute -right-20 bottom-0 size-96 animate-drift rounded-full bg-accent-subtle blur-3xl [animation-delay:-6s]" />
        <div className="absolute top-1/3 left-1/2 size-64 animate-drift rounded-full bg-secondary-subtle/70 blur-3xl [animation-delay:-12s]" />
      </div>
      <Link
        to="/"
        className="group/brand mb-8 inline-flex animate-fade-up items-center gap-3 rounded-md text-2xl font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span className="flex size-11 animate-float items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
          <TentTreeIcon aria-hidden className="size-6 transition-transform duration-300 group-hover/brand:-rotate-12" />
        </span>
        Haven
      </Link>
      <Card className="w-full max-w-md animate-scale-in shadow-lg [--stagger-index:2]">
        <CardHeader className="gap-2">
          <h1 className="type-section-title">{title}</h1>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        <CardFooter className="justify-center text-muted-foreground">
          {footer}
        </CardFooter>
      </Card>
    </main>
  )
}
