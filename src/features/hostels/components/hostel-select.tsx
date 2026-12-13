import * as React from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { useHostel, useHostels } from "../hooks/use-hostels"

const NONE = "none"

interface HostelSelectProps
  extends Omit<React.ComponentProps<typeof SelectTrigger>, "value" | "onChange"> {
  /** A hostel externalId, or "" for none. */
  value: string
  onChange: (hostelId: string) => void
}

export function HostelSelect({ value, onChange, ...triggerProps }: HostelSelectProps) {
  const hostels = useHostels()
  // A preselected hostel (e.g. from a hostel's board) may not be in the list.
  const selected = useHostel(value || undefined)
  const options = [...(hostels.data ?? [])]
  if (selected.data && !options.some((h) => h.externalId === selected.data.externalId)) {
    options.unshift(selected.data)
  }

  return (
    <Select
      value={value || NONE}
      onValueChange={(next) => onChange(next === NONE ? "" : next)}
      disabled={hostels.isPending && !value}
    >
      <SelectTrigger {...triggerProps}>
        <SelectValue placeholder={hostels.isPending ? "Loading hostels…" : "No hostel"} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No hostel</SelectItem>
        {options.map((hostel) => (
          <SelectItem key={hostel.externalId} value={hostel.externalId}>
            {hostel.hostelName}, {hostel.cityLocation}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
