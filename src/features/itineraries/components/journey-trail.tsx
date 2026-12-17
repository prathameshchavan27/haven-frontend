import * as React from "react"
import {
  ClockIcon,
  ExternalLinkIcon,
  FlagTriangleRightIcon,
  FootprintsIcon,
  TentTreeIcon,
} from "lucide-react"

import { IconText } from "@/components/shared/icon-text"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/*
 * One continuous dashed trail runs down the left: the trailhead, a milestone
 * per day with its stops as markers, then a finish flag. Nodes are 40px wide
 * and centred on the trail at x = 20px; content sits 56px in.
 */

const nodeBase =
  "absolute top-0 left-0 z-10 flex size-10 items-center justify-center rounded-full ring-4 ring-background"

function TrailLine({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute left-[19px] w-0 animate-grow-y border-l-2 border-dashed border-secondary",
        className
      )}
    />
  )
}

/** The whole journey. Children are `JourneyDay`s. */
export function JourneyTrail({
  children,
  start,
  finish,
}: {
  children?: React.ReactNode
  start: { title: string; description: string }
  finish: { title: string; description: string; action?: React.ReactNode }
}) {
  return (
    <ol aria-label="Trip days" className="relative">
      <li className="relative pb-8 pl-14">
        <TrailLine className="top-5 bottom-0" />
        <span aria-hidden className={cn(nodeBase, "animate-scale-in bg-accent-subtle text-accent-foreground")}>
          <TentTreeIcon className="size-5" />
        </span>
        <div className="animate-fade-up pt-1.5">
          <p className="type-card-title">{start.title}</p>
          <p className="type-supporting">{start.description}</p>
        </div>
      </li>

      {children}

      <li className="relative pl-14">
        <span aria-hidden className={cn(nodeBase, "animate-scale-in bg-accent text-accent-foreground")}>
          <FlagTriangleRightIcon className="size-5" />
        </span>
        <div className="flex animate-fade-up flex-col items-start gap-3 pt-1.5 sm:flex-row sm:justify-between">
          <div>
            <p className="type-card-title">{finish.title}</p>
            <p className="type-supporting">{finish.description}</p>
          </div>
          {finish.action}
        </div>
      </li>
    </ol>
  )
}

interface JourneyDayProps {
  position: number
  stopCount: number
  actions?: React.ReactNode
  emptyMessage: string
  /** `JourneyStop`s, in order. */
  children?: React.ReactNode
}

/** A day milestone on the trail, with its stops below it. */
export function JourneyDay({ position, stopCount, actions, emptyMessage, children }: JourneyDayProps) {
  const titleId = React.useId()
  const hasStops = React.Children.toArray(children).length > 0

  return (
    <li aria-labelledby={titleId} className="group/day relative animate-fade-up pb-10 pl-14">
      <TrailLine className="top-0 bottom-0" />
      <span
        aria-hidden
        className={cn(
          nodeBase,
          "bg-primary text-base font-semibold text-primary-foreground shadow-md transition-transform duration-300 ease-out group-hover/day:scale-110"
        )}
      >
        {position}
      </span>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h3 id={titleId} className="type-section-title text-primary">
            Day {position}
          </h3>
          <p className="type-supporting">
            {stopCount === 0 ? "No stops yet" : `${stopCount} ${stopCount === 1 ? "stop" : "stops"} on the trail`}
          </p>
        </div>
        {actions}
      </div>

      {hasStops ? (
        <ol className="mt-5 space-y-4">{children}</ol>
      ) : (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-border bg-surface/60 px-4 py-5 text-sm text-muted-foreground">
          <FootprintsIcon aria-hidden className="size-5 shrink-0 animate-float text-secondary" />
          {emptyMessage}
        </div>
      )}
    </li>
  )
}

interface JourneyStopProps {
  /** 1-based position within the day. */
  position: number
  name: string
  timeWindow?: string
  notes?: React.ReactNode
  mapUrl?: string
  /** A compact control beside the name, such as an overflow menu. */
  menu?: React.ReactNode
}

/**
 * A stop on the trail. It slides in when it mounts, so a newly added stop
 * animates while the ones already there stay put.
 */
export function JourneyStop({ position, name, timeWindow, notes, mapUrl, menu }: JourneyStopProps) {
  return (
    <li
      className="group/stop relative animate-stop-in"
      style={{ animationDelay: `${Math.min(position - 1, 8) * 70}ms` }}
    >
      {/* Marker on the trail: 28px, centred on x = 20px of the day. */}
      <span aria-hidden className="absolute top-3 -left-[50px] z-10 flex size-7 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/40 [animation-iteration-count:2]" />
        <span className="relative flex size-7 items-center justify-center rounded-full border-2 border-primary bg-surface text-xs font-semibold text-primary ring-4 ring-background transition-all duration-300 ease-out group-hover/stop:scale-110 group-hover/stop:bg-primary group-hover/stop:text-primary-foreground">
          {position}
        </span>
      </span>
      {/* A short spur from the trail to the card. */}
      <span
        aria-hidden
        className="absolute top-[25px] -left-[22px] w-5 border-t-2 border-dashed border-secondary"
      />

      <Card size="sm" className="hover-lift group-hover/stop:border-secondary">
        <CardContent className="space-y-2">
          <div className="flex items-start gap-2">
            <CardTitle className="flex-1 self-center">
              <h4 className="break-words">{name}</h4>
            </CardTitle>
            {menu && <div className="-my-2 -mr-2 shrink-0">{menu}</div>}
          </div>
          {timeWindow && <IconText icon={ClockIcon}>{timeWindow}</IconText>}
          {notes && <div className="text-sm break-words">{notes}</div>}
          {mapUrl && (
            <div className="pt-1">
              <Button asChild variant="outline" className="group/map">
                <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                  View map
                  <span className="sr-only">for {name} (opens in a new tab)</span>
                  <ExternalLinkIcon
                    aria-hidden
                    className="transition-transform duration-300 group-hover/map:translate-x-0.5 group-hover/map:-translate-y-0.5"
                  />
                </a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  )
}
