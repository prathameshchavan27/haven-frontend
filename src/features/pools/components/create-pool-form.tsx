import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { BikeIcon, CarIcon, CircleAlertIcon, TicketIcon, type LucideIcon } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { HostelSelect } from "@/features/hostels/components/hostel-select"

import { applyServerFieldErrors } from "@/lib/form-errors"

import { getCreatePoolError } from "../api/pool-errors"

import {
  createPoolSchema,
  MAX_ACTIVITY_SEATS,
  maxSeatsByVehicle,
  type CreatePoolValues,
} from "../schemas"
import { DestinationField } from "./destination-field"

interface ChoiceOption<T extends string> {
  value: T
  label: string
  description: string
  icon: LucideIcon
}

const typeOptions: ChoiceOption<CreatePoolValues["type"]>[] = [
  { value: "TRANSPORT", label: "Shared ride", description: "Split a cab or scooter to a place.", icon: CarIcon },
  { value: "ACTIVITY", label: "Group activity", description: "Find people to do something with.", icon: TicketIcon },
]

const vehicleOptions: ChoiceOption<CreatePoolValues["vehicleCategory"]>[] = [
  { value: "CAB", label: "Cab", description: `Up to ${maxSeatsByVehicle.CAB} people`, icon: CarIcon },
  { value: "SCOOTER", label: "Scooter", description: "You and one other", icon: BikeIcon },
]

/** A labelled group of selectable cards. */
function ChoiceCards<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: ChoiceOption<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const idPrefix = React.useId()
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">{legend}</legend>
      <RadioGroup
        value={value}
        onValueChange={(next) => onChange(next as T)}
        className="grid gap-3 sm:grid-cols-2"
      >
        {options.map((option) => {
          const id = `${idPrefix}-${option.value}`
          return (
            <Label
              key={option.value}
              htmlFor={id}
              className="flex min-h-(--control-height-lg) cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface p-4 leading-normal font-normal transition-colors hover:bg-muted has-data-checked:border-primary has-data-checked:bg-secondary-subtle"
            >
              <RadioGroupItem id={id} value={option.value} className="mt-0.5" />
              <span className="min-w-0 space-y-1">
                <span className="flex items-center gap-2 font-medium">
                  <option.icon aria-hidden className="size-4 text-primary" />
                  {option.label}
                </span>
                <span className="block text-sm text-muted-foreground">{option.description}</span>
              </span>
            </Label>
          )
        })}
      </RadioGroup>
    </fieldset>
  )
}

/** The current time as a datetime-local value, for the inputs' min. */
function nowForInput() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

interface CreatePoolFormProps {
  /** Preselects a hostel, e.g. when opened from that hostel's board. */
  defaultHostelId?: string
  onSubmit: (values: CreatePoolValues) => Promise<unknown>
  onCancel: () => void
}

export function CreatePoolForm({ defaultHostelId = "", onSubmit, onCancel }: CreatePoolFormProps) {
  const [formError, setFormError] = React.useState<string | null>(null)
  const joiningId = React.useId()
  const [minTime] = React.useState(nowForInput)

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreatePoolValues>({
    resolver: zodResolver(createPoolSchema),
    defaultValues: {
      type: "TRANSPORT",
      hostelId: defaultHostelId,
      capacity: 4,
      creatorJoining: true,
      pickupLocation: "",
      destinationRegion: undefined,
      destinationName: "",
      destinationId: "",
      vehicleCategory: "CAB",
      departureTime: "",
      activityTime: "",
      price: "",
    },
  })

  const type = useWatch({ control, name: "type" })
  const vehicle = useWatch({ control, name: "vehicleCategory" })
  const maxSeats = type === "TRANSPORT" ? maxSeatsByVehicle[vehicle] : MAX_ACTIVITY_SEATS

  async function submit(values: CreatePoolValues) {
    setFormError(null)
    try {
      await onSubmit(values)
    } catch (error) {
      if (
        applyServerFieldErrors(
          error,
          setError,
          ["type", "capacity", "departureTime", "hostelId", "pickupLocation", "destinationName"],
          { hostelHubId: "hostelId", targetDestinationName: "destinationName" }
        )
      ) {
        return
      }
      const createError = getCreatePoolError(error, values.hostelId)
      if (createError.field) {
        setError(createError.field, { message: createError.message }, { shouldFocus: true })
      } else {
        setFormError(createError.message)
      }
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="space-y-6">
      {formError && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <ChoiceCards legend="What kind of pool?" options={typeOptions} value={field.value} onChange={field.onChange} />
        )}
      />

      <FormField
        label="Hostel"
        description="Pools linked to a hostel show up for travellers staying there."
        error={errors.hostelId?.message}
      >
        {(controlProps) => (
          <Controller
            control={control}
            name="hostelId"
            render={({ field }) => (
              <HostelSelect {...controlProps} value={field.value} onChange={field.onChange} />
            )}
          />
        )}
      </FormField>

      {type === "TRANSPORT" ? (
        <>
          <FormField label="Pickup point" required error={errors.pickupLocation?.message}>
            {(controlProps) => (
              <Input
                autoComplete="off"
                maxLength={150}
                placeholder="e.g. Hostel reception"
                {...controlProps}
                {...register("pickupLocation")}
              />
            )}
          </FormField>

          <FormField
            label="Destination"
            required
            description="Type any place. Choose a state to see stops travellers have planned there."
            error={errors.destinationName?.message}
          >
            {(controlProps) => (
              <Controller
                control={control}
                name="destinationName"
                render={({ field }) => (
                  <Controller
                    control={control}
                    name="destinationRegion"
                    render={({ field: regionField }) => (
                      <DestinationField
                        region={regionField.value}
                        onRegionChange={regionField.onChange}
                        name={field.value}
                        onChange={(name, waypointId) => {
                          field.onChange(name)
                          setValue("destinationId", waypointId)
                        }}
                        onBlur={field.onBlur}
                        inputProps={controlProps}
                      />
                    )}
                  />
                )}
              />
            )}
          </FormField>

          <Controller
            control={control}
            name="vehicleCategory"
            render={({ field }) => (
              <ChoiceCards
                legend="Vehicle"
                options={vehicleOptions}
                value={field.value}
                onChange={(next) => {
                  field.onChange(next)
                  // A scooter seats fewer people, so bring the seat count down.
                  if (getValues("capacity") > maxSeatsByVehicle[next]) {
                    setValue("capacity", maxSeatsByVehicle[next], { shouldValidate: true })
                  }
                }}
              />
            )}
          />

          <FormField label="Departure" required error={errors.departureTime?.message}>
            {(controlProps) => (
              <Input type="datetime-local" min={minTime} {...controlProps} {...register("departureTime")} />
            )}
          </FormField>
        </>
      ) : (
        <>
          <FormField label="Starts" required error={errors.activityTime?.message}>
            {(controlProps) => (
              <Input type="datetime-local" min={minTime} {...controlProps} {...register("activityTime")} />
            )}
          </FormField>

          <FormField
            label="Price per person (₹)"
            description="Leave empty if it's free."
            error={errors.price?.message}
          >
            {(controlProps) => (
              <Input inputMode="decimal" autoComplete="off" placeholder="0" {...controlProps} {...register("price")} />
            )}
          </FormField>
        </>
      )}

      <FormField
        label="Seats"
        required
        description={
          maxSeats === 2
            ? "2 people, including you."
            : `Everyone, including you: 2 to ${maxSeats}.`
        }
        error={errors.capacity?.message}
      >
        {(controlProps) => (
          <Input
            type="number"
            inputMode="numeric"
            min={2}
            max={maxSeats}
            className="sm:max-w-40"
            {...controlProps}
            {...register("capacity", { valueAsNumber: true })}
          />
        )}
      </FormField>

      <Controller
        control={control}
        name="creatorJoining"
        render={({ field }) => (
          <div className="flex min-h-(--control-height) items-center gap-3">
            <Checkbox
              id={joiningId}
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <Label htmlFor={joiningId} className="font-normal">
              I'm going too (takes one seat)
            </Label>
          </div>
        )}
      />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner aria-hidden />}
          {isSubmitting ? "Creating…" : "Create pool"}
        </Button>
      </div>
    </form>
  )
}
