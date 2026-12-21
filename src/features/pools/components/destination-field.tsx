import * as React from "react"
import { CheckIcon, MapPinIcon, MapPinPlusIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { usePlaces } from "@/features/itineraries/hooks/use-itineraries"
import { RegionSelect } from "@/features/masterdata/components/region-select"
import { cn } from "@/lib/utils"

/** How many suggestions to show at once. */
const MAX_SUGGESTIONS = 8

interface DestinationFieldProps {
  region: number | undefined
  onRegionChange: (region: number | undefined) => void
  /** What the traveller typed, e.g. "Badrinath". */
  name: string
  /**
   * Called with the typed name, and the matching planned stop's externalId
   * when the name is one of the state's places, otherwise "".
   */
  onChange: (name: string, waypointId: string) => void
  onBlur?: () => void
  /** Props for the text box, e.g. id and aria-invalid from FormField. */
  inputProps?: React.ComponentProps<typeof Input>
  /** Example shown in the empty box. */
  example?: string
}

type Option =
  | { kind: "place"; key: string; name: string; waypointId: string }
  | { kind: "custom"; key: string; name: string }

/**
 * Any place name, typed freely. Picking a state suggests stops travellers
 * have planned there; choosing one links the pool to that stop.
 */
export function DestinationField({
  region,
  onRegionChange,
  name,
  onChange,
  onBlur,
  inputProps,
  example = "e.g. Badrinath",
}: DestinationFieldProps) {
  const listId = React.useId()
  const places = usePlaces(region)
  const allPlaces = React.useMemo(() => places.data ?? [], [places.data])
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)

  function waypointFor(value: string) {
    const key = value.trim().toLocaleLowerCase()
    return allPlaces.find((place) => place.key === key)?.waypointId ?? ""
  }

  // Suggestions can load after the name was typed; link it once they do.
  React.useEffect(() => {
    if (name) onChange(name, waypointFor(name))
    // Only when the suggestions change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allPlaces])

  const query = name.trim().toLocaleLowerCase()
  const linkedId = waypointFor(name)
  const options: Option[] = allPlaces
    .filter((place) => !query || place.key.includes(query))
    .slice(0, MAX_SUGGESTIONS)
    .map((place) => ({ kind: "place", key: place.key, name: place.name, waypointId: place.waypointId }))
  if (query && !linkedId) {
    options.push({ kind: "custom", key: "__custom", name: name.trim() })
  }

  const showList = open && region !== undefined && options.length > 0

  function choose(option: Option) {
    onChange(option.name, option.kind === "place" ? option.waypointId : "")
    setOpen(false)
    setActive(-1)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, options.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === "Enter" && showList && active >= 0 && options[active]) {
      // Choose the suggestion instead of submitting the form.
      event.preventDefault()
      choose(options[active])
    } else if (event.key === "Escape" && showList) {
      event.preventDefault()
      setOpen(false)
    }
  }

  const activeId = showList && active >= 0 ? `${listId}-${active}` : undefined

  return (
    <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
      <RegionSelect
        aria-label="State to suggest places from"
        value={region}
        onChange={(next) => {
          onRegionChange(next)
          setActive(-1)
        }}
        noneLabel="Choose a state"
      />

      <div className="relative">
        <MapPinIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          autoComplete="off"
          maxLength={150}
          placeholder={region === undefined ? example : "Type or pick a place"}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeId}
          {...inputProps}
          className={cn("pl-9", inputProps?.className)}
          value={name}
          onChange={(event) => {
            onChange(event.target.value, waypointFor(event.target.value))
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false)
            onBlur?.()
          }}
          onKeyDown={handleKeyDown}
        />

        {showList && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Suggested places"
            className="absolute inset-x-0 top-full z-50 mt-1 max-h-72 animate-in overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md duration-100 fade-in-0 zoom-in-95"
          >
            {options.map((option, index) => {
              const selected = option.kind === "place" && option.waypointId === linkedId
              return (
                <li
                  key={option.key}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={selected}
                  // Keeps focus in the text box so blur doesn't close the list first.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                  onMouseEnter={() => setActive(index)}
                  className={cn(
                    "relative flex min-h-11 cursor-default items-center gap-3 rounded-md py-2 pr-9 pl-3 text-sm select-none",
                    index === active && "bg-muted",
                    option.kind === "custom" && "mt-1 border-t border-border pt-3"
                  )}
                >
                  {option.kind === "place" ? (
                    <>
                      <MapPinIcon aria-hidden className="size-4 shrink-0 text-primary" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{option.name}</span>
                        <span className="block text-xs text-muted-foreground">Planned stop</span>
                      </span>
                      {selected && (
                        <CheckIcon aria-hidden className="absolute right-3 size-4 text-primary" />
                      )}
                    </>
                  ) : (
                    <>
                      <MapPinPlusIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">Use “{option.name}”</span>
                        <span className="block text-xs text-muted-foreground">
                          Not a planned stop yet. That's fine.
                        </span>
                      </span>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
