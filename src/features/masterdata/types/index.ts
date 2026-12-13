// Shapes of the /v1/masterdata endpoints in haven-api-docs.json.

export interface Country {
  id: number
  name: string
  code: string | null
}

export interface State {
  id: number
  name: string
  code: string | null
  countryId: number
}
