import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

import { travelTags, type TravelTag } from "../travel-tags"

interface TravelTagPickerProps {
  value: TravelTag[]
  onChange: (tags: TravelTag[]) => void
  disabled?: boolean
}

/** Toggle buttons for each travel tag; selection order follows the list. */
export function TravelTagPicker({ value, onChange, disabled }: TravelTagPickerProps) {
  function toggle(tag: TravelTag) {
    const next = value.includes(tag)
      ? value.filter((selected) => selected !== tag)
      : [...value, tag]
    onChange(travelTags.map((option) => option.value).filter((option) => next.includes(option)))
  }

  return (
    <div className="flex flex-wrap gap-2">
      {travelTags.map((tag) => {
        const selected = value.includes(tag.value)
        return (
          <button
            key={tag.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => toggle(tag.value)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
              selected
                ? "border-primary bg-secondary-subtle text-primary"
                : "border-border bg-surface text-foreground hover:bg-muted"
            )}
          >
            {selected && <CheckIcon aria-hidden className="size-3.5" />}
            {tag.label}
          </button>
        )
      })}
    </div>
  )
}
