import type { ActivityNotes } from "./types"

/** The free-text note Haven's UI saves under `activityNotes.notes`. */
export function getNoteText(notes: ActivityNotes | null) {
  return typeof notes?.notes === "string" ? notes.notes : ""
}

/** Other keys, e.g. from data entered outside this UI, shown as label/value. */
export function getExtraNotes(notes: ActivityNotes | null) {
  return Object.entries(notes ?? {})
    .filter(([key, value]) => key !== "notes" && value != null && value !== "")
    .map(([key, value]) => ({
      label: key
        .replace(/[_-]+/g, " ")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/^./, (c) => c.toUpperCase()),
      value: typeof value === "object" ? JSON.stringify(value) : String(value),
    }))
}

/** Replaces the note while keeping any other keys. */
export function withNoteText(notes: ActivityNotes | null, text: string) {
  const next: ActivityNotes = { ...notes }
  if (text) next.notes = text
  else delete next.notes
  return next
}
