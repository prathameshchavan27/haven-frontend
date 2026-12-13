import * as React from "react"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { useRegions } from "../hooks/use-regions"

const NONE = "none"

interface RegionSelectProps
  extends Omit<React.ComponentProps<typeof SelectTrigger>, "value" | "onChange"> {
  value: number | undefined
  onChange: (stateId: number | undefined) => void
  /** Label for the empty choice, e.g. "All regions". */
  noneLabel: string
}

/** A state picker grouped by country. */
export function RegionSelect({
  value,
  onChange,
  noneLabel,
  ...triggerProps
}: RegionSelectProps) {
  const { groups, isPending, isError } = useRegions()

  const placeholder = isPending
    ? "Loading regions…"
    : isError
      ? "Regions unavailable"
      : noneLabel

  return (
    <Select
      value={value === undefined ? NONE : String(value)}
      onValueChange={(next) => onChange(next === NONE ? undefined : Number(next))}
      disabled={isPending || isError}
    >
      <SelectTrigger {...triggerProps}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>{noneLabel}</SelectItem>
        {groups.map(({ country, states }) => (
          <React.Fragment key={country.id}>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>{country.name}</SelectLabel>
              {states.map((state) => (
                <SelectItem key={state.id} value={String(state.id)}>
                  {state.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </React.Fragment>
        ))}
      </SelectContent>
    </Select>
  )
}
