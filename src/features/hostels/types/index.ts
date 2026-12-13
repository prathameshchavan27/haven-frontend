// Shapes of the /v1/hostels endpoints in haven-api-docs.json.

export interface Hostel {
  externalId: string
  hostelName: string
  cityLocation: string
  qrSlugKey: string
  /** "ACTIVE" is the only value seen so far; the API docs don't list others. */
  status: string
}

/** HostelRequest to create one; HostelPatchRequest uses the same fields. */
export interface HostelRequest {
  hostelName: string
  cityLocation: string
}
