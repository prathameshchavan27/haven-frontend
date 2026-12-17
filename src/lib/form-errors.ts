import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form"

import { getFieldErrors } from "./api-error"

/**
 * Shows a 400's per-field messages on the matching inputs. `fieldMap` maps
 * request field names to form field names where they differ; fields not in
 * the form are skipped. Returns true when at least one message was shown.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
  fieldMap: Partial<Record<string, FieldPath<T>>> = {}
): boolean {
  const serverErrors = getFieldErrors(error)
  let shown = false
  for (const [serverField, message] of Object.entries(serverErrors)) {
    const field = fieldMap[serverField] ?? (serverField as FieldPath<T>)
    if (!fields.includes(field)) continue
    setError(field, { message: sentence(message) }, { shouldFocus: !shown })
    shown = true
  }
  return shown
}

/** Spring's default messages are lower case without a full stop. */
function sentence(message: string) {
  const trimmed = message.trim()
  if (!trimmed) return trimmed
  const capitalised = trimmed[0].toUpperCase() + trimmed.slice(1)
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`
}
