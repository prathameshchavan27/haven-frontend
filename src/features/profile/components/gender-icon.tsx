import { NonBinaryIcon } from "lucide-react"

import { cn } from "@/lib/utils"

import { genders, type Gender } from "../genders"

// Restroom-sign figures: easier to read at a glance than ♂ and ♀.
function FigureIcon({ dress, className }: { dress: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="4.5" r="2.5" />
      {dress ? (
        <path d="M10 8.5h4l3.5 8.5h-3v5h-5v-5h-3z" />
      ) : (
        <path d="M9 8.5h6a1.5 1.5 0 0 1 1.5 1.5v6h-2v6h-5v-6h-2v-6A1.5 1.5 0 0 1 9 8.5z" />
      )}
    </svg>
  )
}

/**
 * A small figure for a traveller's gender, named on hover and to screen
 * readers. Shows nothing when it's unknown (the API sends null to guests and
 * for users who haven't set it) or when they'd rather not say.
 */
// Theme colours only: the slate blue, the warm terracotta and the amber.
const tints: Record<Exclude<Gender, "PREFER_NOT_TO_SAY">, string> = {
  MALE: "bg-info-subtle text-info",
  FEMALE: "bg-destructive-subtle text-destructive",
  NON_BINARY: "bg-warning-subtle text-warning",
}

export function GenderIcon({ gender, className }: { gender?: Gender | null; className?: string }) {
  if (!gender || gender === "PREFER_NOT_TO_SAY") return null
  const label = genders.find((option) => option.value === gender)?.label
  const iconClass = "size-3.5"

  return (
    <span
      title={label}
      className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-full", tints[gender], className)}
    >
      {gender === "NON_BINARY" ? (
        <NonBinaryIcon aria-hidden className={iconClass} />
      ) : (
        <FigureIcon dress={gender === "FEMALE"} className={iconClass} />
      )}
      <span className="sr-only">{label}</span>
    </span>
  )
}
