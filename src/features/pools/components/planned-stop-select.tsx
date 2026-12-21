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

/** Radix Select can't use "" as a value. */
const NONE = "none"

interface PlannedStopSelectProps {
  region: number | undefined
  onRegionChange: (region: number | undefined) => void
  /** A waypoint externalId, or "" for none. */
  value: string
  onChange: (waypointId: string) => void
  /** Props for the stop trigger, e.g. id and aria-invalid from FormField. */
  stopProps?: React.ComponentProps<typeof SelectTrigger>
}

/** An optional planned stop: pick a state, then one of its stops. */
export function PlannedStopSelect({
  region,
  onRegionChange,
  value,
  onChange,
  stopProps,
}: PlannedStopSelectProps) {
  const places = usePlaces(region)
  const options = places.data ?? []

  const placeholder =
    region === undefined
      ? "Pick a state first"
      : places.isPending
        ? "Loading places…"
        : places.isError
          ? "Places unavailable"
          : options.length === 0
            ? "No planned stops here yet"
            : "Choose a stop"

  return (
    <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
      <RegionSelect
        aria-label="State"
        value={region}
        onChange={(next) => {
          onRegionChange(next)
          onChange("")
        }}
        noneLabel="Choose a state"
      />
      <Select
        value={value || (options.length > 0 ? NONE : undefined)}
        onValueChange={(next) => onChange(next === NONE ? "" : next)}
        disabled={region === undefined || places.isPending || options.length === 0}
      >
        <SelectTrigger aria-label="Planned stop" {...stopProps}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>No specific stop</SelectItem>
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
