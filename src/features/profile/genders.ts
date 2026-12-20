// The Gender enum on /v1/users/profile and /v1/users/complete-profile.
export const genders = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
  { value: "NON_BINARY", label: "Non-binary" },
  { value: "PREFER_NOT_TO_SAY", label: "Prefer not to say" },
] as const

export type Gender = (typeof genders)[number]["value"]

export const genderValues = genders.map((gender) => gender.value) as [Gender, ...Gender[]]
