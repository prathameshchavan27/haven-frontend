import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import type { UserProfile } from "@/features/auth/types"
import { RegionSelect } from "@/features/masterdata/components/region-select"
import { useRegions } from "@/features/masterdata/hooks/use-regions"
import { getApiErrorMessage } from "@/lib/api-error"

import { genders } from "../genders"
import { profileSchema, type ProfileValues } from "../schemas"
import { travelTagValues, type TravelTag } from "../travel-tags"
import { TravelTagPicker } from "./travel-tag-picker"

interface ProfileFormProps {
  profile: UserProfile
  submitLabel: string
  onSubmit: (values: ProfileValues) => Promise<unknown>
}

function isTravelTag(tag: string): tag is TravelTag {
  return (travelTagValues as string[]).includes(tag)
}

/** The profile only names its region, so find the id among the regions. */
function useProfileStateId(profile: UserProfile) {
  const { groups } = useRegions()
  return React.useMemo(() => {
    if (!profile.stateName) return undefined
    const group = groups.find(({ country }) => country.name === profile.countryName)
    return group?.states.find((state) => state.name === profile.stateName)?.id
  }, [groups, profile.countryName, profile.stateName])
}

export function ProfileForm({ profile, submitLabel, onSubmit }: ProfileFormProps) {
  const [formError, setFormError] = React.useState<string | null>(null)
  const stateId = useProfileStateId(profile)
  const tagsHintId = React.useId()
  const genderId = React.useId()
  const genderHintId = React.useId()

  const {
    register,
    control,
    handleSubmit,
    reset,
    resetField,
    getFieldState,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      hometown: profile.hometown ?? "",
      stateId,
      travelTags: profile.travelTags.filter(isTravelTag),
      gender: profile.gender ?? undefined,
    },
  })

  // Regions load after the form mounts; fill in the saved one unless the
  // user has already picked another.
  React.useEffect(() => {
    if (stateId !== undefined && !getFieldState("stateId").isDirty) {
      resetField("stateId", { defaultValue: stateId })
    }
  }, [stateId, getFieldState, resetField])

  async function submit(values: ProfileValues) {
    setFormError(null)
    try {
      await onSubmit(values)
      reset(values)
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "We couldn't save your profile. Please try again.")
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

      <FormField label="Hometown" required error={errors.hometown?.message}>
        {(controlProps) => (
          <Input
            autoComplete="address-level2"
            maxLength={255}
            placeholder="e.g. Pune"
            {...controlProps}
            {...register("hometown")}
          />
        )}
      </FormField>

      <FormField
        label="Home region"
        required
        description="Used to suggest itineraries and pools near you."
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
                noneLabel="Choose a region"
              />
            )}
          />
        )}
      </FormField>

      <fieldset className="space-y-3" aria-describedby={genderHintId}>
        <legend className="mb-1 text-sm font-medium">
          Gender <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <p id={genderHintId} className="text-sm text-muted-foreground">
          Helps travellers find pools they're comfortable joining.
        </p>
        <Controller
          control={control}
          name="gender"
          render={({ field }) => (
            <RadioGroup
              value={field.value ?? ""}
              onValueChange={field.onChange}
              disabled={isSubmitting}
              className="flex flex-wrap gap-2"
            >
              {genders.map((gender) => {
                const id = `${genderId}-${gender.value}`
                return (
                  <Label
                    key={gender.value}
                    htmlFor={id}
                    className="flex min-h-(--control-height) cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 font-normal transition-colors hover:bg-muted has-data-checked:border-primary has-data-checked:bg-secondary-subtle"
                  >
                    <RadioGroupItem id={id} value={gender.value} />
                    {gender.label}
                  </Label>
                )
              })}
            </RadioGroup>
          )}
        />
      </fieldset>

      <fieldset className="space-y-3" aria-describedby={tagsHintId}>
        <legend className="mb-1 text-sm font-medium">
          How do you travel?
          <span aria-hidden className="ml-1 text-destructive">
            *
          </span>
        </legend>
        <p id={tagsHintId} className="text-sm text-muted-foreground">
          Pick as many as fit. Other travellers see these on your profile.
        </p>
        <Controller
          control={control}
          name="travelTags"
          render={({ field }) => (
            <TravelTagPicker
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting}
            />
          )}
        />
        {errors.travelTags && (
          <p role="alert" className="text-sm text-destructive">
            {errors.travelTags.message}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {isDirty && (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => reset()}
          >
            Discard changes
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner aria-hidden />}
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  )
}
