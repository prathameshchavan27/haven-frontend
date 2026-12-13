import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api-error"

import { useSaveWaypoint } from "../hooks/use-itineraries"
import { getNoteText, withNoteText } from "../notes"
import { newWaypointSchema, waypointSchema, type WaypointValues } from "../schemas"
import type { ItineraryDay, Waypoint } from "../types"

export type WaypointDialogTarget =
  | { mode: "add"; day: ItineraryDay; dayLabel: string }
  | { mode: "edit"; waypoint: Waypoint }

export interface WaypointDialogState {
  target: WaypointDialogTarget
  open: boolean
  /** Changes on every opening so the form starts from fresh values. */
  session: number
}

interface WaypointDialogProps {
  itineraryId: string
  /** Kept after closing so the content doesn't vanish mid-animation. */
  state: WaypointDialogState | null
  onClose: () => void
}

export function WaypointDialog({ itineraryId, state, onClose }: WaypointDialogProps) {
  return (
    <Dialog open={state?.open ?? false} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {state && (
          <WaypointForm
            key={state.session}
            itineraryId={itineraryId}
            target={state.target}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function WaypointForm({
  itineraryId,
  target,
  onDone,
}: {
  itineraryId: string
  target: WaypointDialogTarget
  onDone: () => void
}) {
  const saveWaypoint = useSaveWaypoint(itineraryId)
  const [formError, setFormError] = React.useState<string | null>(null)
  const isAdd = target.mode === "add"
  const existing = isAdd ? null : target.waypoint

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WaypointValues>({
    resolver: zodResolver(isAdd ? newWaypointSchema : waypointSchema),
    defaultValues: {
      locationName: existing?.locationName ?? "",
      city: "",
      timeWindow: existing?.timeWindow ?? "",
      mapUrl: existing?.mapUrl ?? "",
      notes: getNoteText(existing?.activityNotes ?? null),
    },
  })

  async function submit(values: WaypointValues) {
    setFormError(null)
    const body = {
      locationName: values.locationName,
      timeWindow: values.timeWindow,
      mapUrl: values.mapUrl,
      activityNotes: withNoteText(existing?.activityNotes ?? null, values.notes),
    }

    try {
      if (target.mode === "add") {
        const last = target.day.waypoints.at(-1)
        await saveWaypoint.mutateAsync({
          mode: "add",
          dayId: target.day.externalId,
          body: {
            ...body,
            city: values.city,
            sequencePosition: (last?.sequencePosition ?? 0) + 1,
          },
        })
        toast.success(`Added ${values.locationName}`)
      } else {
        await saveWaypoint.mutateAsync({
          mode: "update",
          waypointId: target.waypoint.externalId,
          body,
        })
        toast.success("Stop updated")
      }
      onDone()
    } catch (error) {
      setFormError(getApiErrorMessage(error, "We couldn't save this stop. Please try again."))
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{isAdd ? `Add a stop to ${target.dayLabel}` : "Edit stop"}</DialogTitle>
        <DialogDescription>
          {isAdd
            ? "Stops are added to the end of the day. You can reorder them later."
            : "Update the details travellers see for this stop."}
        </DialogDescription>
      </DialogHeader>

      {formError && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FormField label="Place" required error={errors.locationName?.message}>
        {(control) => (
          <Input
            autoComplete="off"
            maxLength={150}
            placeholder="e.g. Bhagsu Waterfall"
            autoFocus
            {...control}
            {...register("locationName")}
          />
        )}
      </FormField>

      {isAdd && (
        <FormField label="City or town" required error={errors.city?.message}>
          {(control) => (
            <Input
              autoComplete="address-level2"
              placeholder="e.g. McLeod Ganj"
              {...control}
              {...register("city")}
            />
          )}
        </FormField>
      )}

      <FormField
        label="Time"
        description="Any format, e.g. 9:00 AM – 11:00 AM or Sunset."
        error={errors.timeWindow?.message}
      >
        {(control) => (
          <Input
            autoComplete="off"
            maxLength={50}
            {...control}
            {...register("timeWindow")}
          />
        )}
      </FormField>

      <FormField label="Map link" error={errors.mapUrl?.message}>
        {(control) => (
          <Input
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://maps.google.com/…"
            {...control}
            {...register("mapUrl")}
          />
        )}
      </FormField>

      <FormField label="Notes" error={errors.notes?.message}>
        {(control) => (
          <Textarea
            rows={3}
            maxLength={1000}
            placeholder="Tickets, what to bring, where to eat…"
            {...control}
            {...register("notes")}
          />
        )}
      </FormField>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSubmitting}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner aria-hidden />}
          {isSubmitting ? "Saving…" : isAdd ? "Add stop" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  )
}
