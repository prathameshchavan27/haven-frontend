import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon } from "lucide-react"
import { useForm } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage, getErrorStatus } from "@/lib/api-error"
import { applyServerFieldErrors } from "@/lib/form-errors"

import { hostelSchema, type HostelValues } from "../schemas"

interface HostelFormProps {
  defaultValues?: HostelValues
  submitLabel: string
  submittingLabel: string
  onSubmit: (values: HostelValues) => Promise<unknown>
  onCancel?: () => void
}

function getHostelFormError(error: unknown) {
  if (getErrorStatus(error) === 403) {
    return "Only the hostel's owner can change it."
  }
  return getApiErrorMessage(error, "We couldn't save the hostel. Please try again.")
}

export function HostelForm({
  defaultValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}: HostelFormProps) {
  const [formError, setFormError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<HostelValues>({
    resolver: zodResolver(hostelSchema),
    defaultValues: { hostelName: "", cityLocation: "", ...defaultValues },
  })

  async function submit(values: HostelValues) {
    setFormError(null)
    try {
      await onSubmit(values)
    } catch (error) {
      if (applyServerFieldErrors(error, setError, ["hostelName", "cityLocation"])) return
      setFormError(getHostelFormError(error))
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

      <FormField label="Hostel name" required error={errors.hostelName?.message}>
        {(controlProps) => (
          <Input
            autoComplete="organization"
            maxLength={255}
            placeholder="e.g. BoHomes"
            {...controlProps}
            {...register("hostelName")}
          />
        )}
      </FormField>

      <FormField
        label="City"
        required
        description="Travellers see this next to the name, e.g. “BoHomes, Rishikesh”."
        error={errors.cityLocation?.message}
      >
        {(controlProps) => (
          <Input
            autoComplete="address-level2"
            maxLength={255}
            placeholder="e.g. Rishikesh"
            {...controlProps}
            {...register("cityLocation")}
          />
        )}
      </FormField>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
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
