import * as React from "react"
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
    <main className="flex min-h-svh flex-col items-center px-4 py-10 sm:justify-center sm:py-16">
      <Link
        to="/"
        className="mb-8 rounded-md text-2xl font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Haven
      </Link>
      <Card className="w-full max-w-md">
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
