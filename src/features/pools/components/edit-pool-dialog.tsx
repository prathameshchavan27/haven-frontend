import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage, getErrorStatus, getServerMessage } from "@/lib/api-error"
import { applyServerFieldErrors } from "@/lib/form-errors"

import { vehicleLabels } from "../format"
import { useUpdatePool } from "../hooks/use-pools"
import {
  durationOptions,
  getEditPoolValues,
  makeEditPoolSchema,
  MAX_ACTIVITY_DESCRIPTION,
  MAX_ACTIVITY_SEATS,
  maxSeatsByVehicle,
  toUpdatePoolRequest,
  type EditPoolValues,
} from "../schemas"
import type { Pool, VehicleCategory } from "../types"

/** Radix Select can't use "" as a value, so "not sure" gets its own. */
const NOT_SURE = "not-sure"

/** The current time as a datetime-local value, for the inputs' min. */
function nowForInput() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

interface EditPoolDialogProps {
  pool: Pool
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The organiser's form for changing a pool's details while it's open or locked. */
export function EditPoolDialog({ pool, open, onOpenChange }: EditPoolDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit pool details</DialogTitle>
          <DialogDescription>
            Travellers who've joined see the changes straight away.
          </DialogDescription>
        </DialogHeader>
        {/* Remounted on each open so it starts from the pool as it is now. */}
        {open && <EditPoolForm pool={pool} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function EditPoolForm({ pool, onDone }: { pool: Pool; onDone: () => void }) {
  const updatePool = useUpdatePool(pool.externalId)
  const [formError, setFormError] = React.useState<string | null>(null)
  const [minTime] = React.useState(nowForInput)
  const [initial] = React.useState(() => getEditPoolValues(pool))
  const schema = React.useMemo(() => makeEditPoolSchema(pool), [pool])

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<EditPoolValues>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  })

  const vehicle = useWatch({ control, name: "vehicleCategory" })
  const maxSeats = pool.type === "TRANSPORT" ? maxSeatsByVehicle[vehicle] : MAX_ACTIVITY_SEATS
  const minSeats = Math.max(2, pool.filledSeats)

  async function submit(values: EditPoolValues) {
    setFormError(null)
    const body = toUpdatePoolRequest(pool, values)
    if (Object.keys(body).length === 0) {
      onDone()
      return
    }
    try {
      await updatePool.mutateAsync(body)
      toast.success("Pool details saved.")
      onDone()
    } catch (error) {
      if (
        applyServerFieldErrors(
          error,
          setError,
          [
            "capacity",
            "pickupLocation",
            "destinationName",
            "vehicleCategory",
            "departureTime",
            "activityName",
            "location",
            "meetingPoint",
            "activityTime",
            "durationMinutes",
            "price",
            "description",
            "bookingUrl",
          ],
          { targetDestinationName: "destinationName", pricePerPerson: "price" }
        )
      ) {
        return
      }
      // A 409 is a rule like "fewer seats than people already in"; the backend says which.
      setFormError(
        getErrorStatus(error) === 409
          ? (getServerMessage(error) ?? "The pool has changed. Close this and try again.")
          : getApiErrorMessage(error, "We couldn't save your changes. Please try again.")
      )
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="space-y-5">
      {formError && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      {pool.type === "TRANSPORT" ? (
        <>
          <FormField label="Destination" required error={errors.destinationName?.message}>
            {(controlProps) => (
              <Input autoComplete="off" maxLength={150} {...controlProps} {...register("destinationName")} />
            )}
          </FormField>

          <FormField label="Pickup point" required error={errors.pickupLocation?.message}>
            {(controlProps) => (
              <Input autoComplete="off" maxLength={150} {...controlProps} {...register("pickupLocation")} />
            )}
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Departure" required error={errors.departureTime?.message}>
              {(controlProps) => (
                <Input type="datetime-local" min={minTime} {...controlProps} {...register("departureTime")} />
              )}
            </FormField>

            <FormField label="Vehicle" error={errors.vehicleCategory?.message}>
              {(controlProps) => (
                <Controller
                  control={control}
                  name="vehicleCategory"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(next) => field.onChange(next as VehicleCategory)}>
                      <SelectTrigger {...controlProps} onBlur={field.onBlur}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(vehicleLabels) as VehicleCategory[]).map((category) => (
                          <SelectItem key={category} value={category}>
                            {vehicleLabels[category]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>
          </div>
        </>
      ) : (
        <>
          <FormField label="Activity name" required error={errors.activityName?.message}>
            {(controlProps) => (
              <Input autoComplete="off" maxLength={150} {...controlProps} {...register("activityName")} />
            )}
          </FormField>

          <FormField
            label="Where"
            required
            description={
              pool.details?.targetWaypointName
                ? `Linked to the planned stop ${pool.details.targetWaypointName}; the link itself can't change.`
                : undefined
            }
            error={errors.location?.message}
          >
            {(controlProps) => (
              <Input autoComplete="off" maxLength={150} {...controlProps} {...register("location")} />
            )}
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Starts" required error={errors.activityTime?.message}>
              {(controlProps) => (
                <Input type="datetime-local" min={minTime} {...controlProps} {...register("activityTime")} />
              )}
            </FormField>

            <FormField label="How long" error={errors.durationMinutes?.message}>
              {(controlProps) => (
                <Controller
                  control={control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <Select
                      value={field.value || NOT_SURE}
                      onValueChange={(next) => field.onChange(next === NOT_SURE ? "" : next)}
                    >
                      <SelectTrigger {...controlProps} onBlur={field.onBlur}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {/* The API can't clear a duration once it's set. */}
                        {!initial.durationMinutes && <SelectItem value={NOT_SURE}>Not sure</SelectItem>}
                        {initial.durationMinutes &&
                          !durationOptions.some((option) => option.value === initial.durationMinutes) && (
                            <SelectItem value={initial.durationMinutes}>{initial.durationMinutes} min</SelectItem>
                          )}
                        {durationOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>
          </div>

          <FormField label="Meeting point" error={errors.meetingPoint?.message}>
            {(controlProps) => (
              <Input autoComplete="off" maxLength={150} {...controlProps} {...register("meetingPoint")} />
            )}
          </FormField>

          <FormField
            label="Price per person (₹)"
            description="Enter 0 if it's free."
            error={errors.price?.message}
          >
            {(controlProps) => (
              <Input inputMode="decimal" autoComplete="off" {...controlProps} {...register("price")} />
            )}
          </FormField>

          <FormField
            label="Description"
            description={`Up to ${MAX_ACTIVITY_DESCRIPTION} characters.`}
            error={errors.description?.message}
          >
            {(controlProps) => (
              <Textarea
                rows={4}
                maxLength={MAX_ACTIVITY_DESCRIPTION}
                {...controlProps}
                {...register("description")}
              />
            )}
          </FormField>

          <FormField
            label="Booking link"
            description="Leave empty to remove it."
            error={errors.bookingUrl?.message}
          >
            {(controlProps) => (
              <Input
                type="url"
                inputMode="url"
                autoComplete="off"
                maxLength={500}
                placeholder="https://"
                {...controlProps}
                {...register("bookingUrl")}
              />
            )}
          </FormField>
        </>
      )}

      <FormField
        label="Seats"
        required
        description={
          pool.filledSeats > 2
            ? `${pool.filledSeats} are already taken, so ${minSeats} to ${maxSeats}.`
            : `Everyone, including you: 2 to ${maxSeats}.`
        }
        error={errors.capacity?.message}
      >
        {(controlProps) => (
          <Input
            type="number"
            inputMode="numeric"
            min={minSeats}
            max={maxSeats}
            className="w-32"
            {...controlProps}
            {...register("capacity", { valueAsNumber: true })}
          />
        )}
      </FormField>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSubmitting}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting && <Spinner aria-hidden />}
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  )
}
