import { useQueries, useQuery } from "@tanstack/react-query"

import { masterdataApi } from "../api/masterdata-api"
import type { Country, State } from "../types"

export interface RegionGroup {
  country: Country
  states: State[]
}

// Master data rarely changes, so it is cached for the whole session.
const masterdataOptions = { staleTime: Infinity, gcTime: Infinity } as const

/** Every state, grouped by country and sorted by name. */
export function useRegions() {
  const countries = useQuery({
    queryKey: ["masterdata", "countries"],
    queryFn: masterdataApi.getCountries,
    ...masterdataOptions,
  })

  const states = useQueries({
    queries: (countries.data ?? []).map((country) => ({
      queryKey: ["masterdata", "states", country.id],
      queryFn: () => masterdataApi.getStates(country.id),
      ...masterdataOptions,
    })),
  })

  const groups: RegionGroup[] = (countries.data ?? []).map(
    (country, index) => ({
      country,
      states: [...(states[index]?.data ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    })
  )

  return {
    groups,
    isPending: countries.isPending || states.some((query) => query.isPending),
    isError: countries.isError || states.some((query) => query.isError),
  }
}
