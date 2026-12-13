import * as React from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { usePlaces } from "@/features/itineraries/hooks/use-itineraries"
import { RegionSelect } from "@/features/masterdata/components/region-select"

interface DestinationSelectProps {
  region: number | undefined
  onRegionChange: (region: number | undefined) => void
  /** A waypoint externalId. */
  value: string
  onChange: (waypointId: string) => void
  /** Props for the place trigger, e.g. id and aria-invalid from FormField. */
  placeProps?: React.ComponentProps<typeof SelectTrigger>
}

/** Destinations are stops travellers have planned, picked by region first. */
export function DestinationSelect({
  region,
  onRegionChange,
  value,
  onChange,
  placeProps,
}: DestinationSelectProps) {
  const places = usePlaces(region)
  const options = places.data ?? []

  const placeholder =
    region === undefined
      ? "Pick a region first"
      : places.isPending
        ? "Loading places…"
        : places.isError
          ? "Places unavailable"
          : options.length === 0
            ? "No places in this region yet"
            : "Choose a place"

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <RegionSelect
        aria-label="Destination region"
        value={region}
        onChange={(next) => {
          onRegionChange(next)
          onChange("")
        }}
        noneLabel="Choose a region"
      />
      <Select
        value={value || undefined}
        onValueChange={onChange}
        disabled={region === undefined || places.isPending || options.length === 0}
      >
        <SelectTrigger {...placeProps}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((place) => (
            <SelectItem key={place.key} value={place.waypointId}>
              {place.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
