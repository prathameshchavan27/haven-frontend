// The TravelTag enum from haven-api-docs.json, in display order.
export const travelTags = [
  { value: "TRAVELLER", label: "Traveller" },
  { value: "BACKPACKER", label: "Backpacker" },
  { value: "EXPLORER", label: "Explorer" },
  { value: "SLOW_TRAVELLER", label: "Slow traveller" },
  { value: "TREKKER", label: "Trekker" },
  { value: "MOUNTAIN_GOAT", label: "Mountain goat" },
  { value: "NATURE_LOVER", label: "Nature lover" },
  { value: "WILDLIFE_ENTHUSIAST", label: "Wildlife enthusiast" },
  { value: "BEACH_BUM", label: "Beach bum" },
  { value: "ISLAND_HOPPER", label: "Island hopper" },
  { value: "ADRENALINE_JUNKIE", label: "Adrenaline junkie" },
  { value: "CAR_ENTHUSIAST", label: "Car enthusiast" },
  { value: "HISTORICAL_EXPLORER", label: "History explorer" },
  { value: "MUSEUM_BUFF", label: "Museum buff" },
  { value: "FOODIE", label: "Foodie" },
  { value: "CAFE_HOPPER", label: "Café hopper" },
  { value: "NIGHT_OWL", label: "Night owl" },
  { value: "FESTIVAL_GOER", label: "Festival goer" },
  { value: "WELLNESS_SEEKER", label: "Wellness seeker" },
  { value: "LUXURY_SEEKER", label: "Luxury seeker" },
  { value: "SHUTTERBUG", label: "Shutterbug" },
] as const

export type TravelTag = (typeof travelTags)[number]["value"]

export const travelTagValues = travelTags.map((tag) => tag.value) as [
  TravelTag,
  ...TravelTag[],
]

const labels = new Map<string, string>(travelTags.map((tag) => [tag.value, tag.label]))

/** Falls back to the raw value so a tag added on the backend still shows. */
export function getTravelTagLabel(tag: string) {
  return labels.get(tag) ?? tag
}
