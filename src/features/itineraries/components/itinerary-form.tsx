import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon, GlobeIcon, LockIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { RegionSelect } from "@/features/masterdata/components/region-select"
import { getApiErrorMessage } from "@/lib/api-error"

import { itinerarySchema, type ItineraryValues } from "../schemas"

const visibilityOptions = [
  {
    value: "PRIVATE",
    label: "Private",
    description: "Only you can see it.",
    icon: LockIcon,
  },
  {
    value: "PUBLIC",
    label: "Public",
    description: "Anyone on Haven can view and copy it.",
    icon: GlobeIcon,
  },
] as const

interface ItineraryFormProps {
  defaultValues?: Partial<ItineraryValues>
  /** Editing can't show or clear the current region; the API doesn't allow it. */
  mode: "create" | "edit"
  submitLabel: string
  submittingLabel: string
  onSubmit: (values: ItineraryValues) => Promise<unknown>
  onCancel?: () => void
}

export function ItineraryForm({
  defaultValues,
  mode,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}: ItineraryFormProps) {
  const [formError, setFormError] = React.useState<string | null>(null)
  const optionIdPrefix = React.useId()

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ItineraryValues>({
    resolver: zodResolver(itinerarySchema),
    defaultValues: {
      title: "",
      description: "",
      visibility: "PRIVATE",
      stateId: undefined,
      ...defaultValues,
    },
  })

  async function submit(values: ItineraryValues) {
    setFormError(null)
    try {
      await onSubmit(values)
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "We couldn't save your itinerary. Please try again.")
      )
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

      <FormField label="Title" required error={errors.title?.message}>
        {(controlProps) => (
          <Input
            autoComplete="off"
            maxLength={100}
            placeholder="e.g. A week in the Kangra valley"
            {...controlProps}
            {...register("title")}
          />
        )}
      </FormField>

      <FormField
        label="Description"
        description="A line about the trip, up to 150 characters."
        error={errors.description?.message}
      >
        {(controlProps) => (
          <Textarea
            rows={3}
            maxLength={150}
            {...controlProps}
            {...register("description")}
          />
        )}
      </FormField>

      <FormField
        label="Region"
        description={
          mode === "edit"
            ? "Pick a region to change it. Leave as is to keep the current one."
            : "Helps travellers find your itinerary."
        }
        error={errors.stateId?.message}
      >
        {(controlProps) => (
          <Controller
            control={control}
            name="stateId"
            render={({ field }) => (
              <RegionSelect
                {...controlProps}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                noneLabel={mode === "edit" ? "Keep current region" : "No specific region"}
              />
            )}
          />
        )}
      </FormField>

      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-medium">Who can see it</legend>
        <Controller
          control={control}
          name="visibility"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={field.onChange}
              className="grid gap-3 sm:grid-cols-2"
            >
              {visibilityOptions.map((option) => {
                const id = `${optionIdPrefix}-${option.value}`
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
                      <span className="block text-sm text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </Label>
                )
              })}
            </RadioGroup>
          )}
        />
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner aria-hidden />}
          {isSubmitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  )
}
