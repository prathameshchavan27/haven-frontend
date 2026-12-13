import { ClockIcon, ExternalLinkIcon, MapPinIcon } from "lucide-react"

import { IconText } from "@/components/shared/icon-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardTitle } from "@/components/ui/card"

import type { Place } from "../places"

export function PlaceCard({ place }: { place: Place }) {
  return (
    <Card size="sm" className="h-full">
      <CardContent className="flex h-full flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary-subtle text-primary">
            <MapPinIcon aria-hidden className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <CardTitle>
              <h3 className="break-words">{place.name}</h3>
            </CardTitle>
            {place.count > 1 && (
              <Badge variant="neutral">In {place.count} itineraries</Badge>
            )}
          </div>
        </div>
        {place.timeWindow && <IconText icon={ClockIcon}>{place.timeWindow}</IconText>}
        {place.notes && (
          <p className="line-clamp-3 text-sm whitespace-pre-line">{place.notes}</p>
        )}
        {place.mapUrl && (
          <Button asChild variant="outline" className="mt-auto self-start">
            <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">
              View map
              <span className="sr-only">for {place.name} (opens in a new tab)</span>
              <ExternalLinkIcon aria-hidden />
            </a>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
