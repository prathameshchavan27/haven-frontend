import { apiClient } from "@/lib/axios"

import type { Country, State } from "../types"

export const masterdataApi = {
  getCountries: () =>
    apiClient
      .get<Country[]>("/v1/masterdata/countries")
      .then((response) => response.data),

  getStates: (countryId: number) =>
    apiClient
      .get<State[]>(`/v1/masterdata/countries/${countryId}/states`)
      .then((response) => response.data),
}
