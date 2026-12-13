import * as React from "react"

import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface FormFieldControlProps {
  id: string
  required?: boolean
  "aria-invalid"?: true
  "aria-describedby"?: string
}

interface FormFieldProps {
  label: string
  description?: React.ReactNode
  error?: string
  required?: boolean
  className?: string
  /** Spread the given props onto the control so it is labelled correctly. */
  children: (controlProps: FormFieldControlProps) => React.ReactNode
}

/**
 * <FormField label="Email" error={errors.email?.message}>
 *   {(control) => <Input type="email" {...control} {...register("email")} />}
 * </FormField>
 */
export function FormField({
  label,
  description,
  error,
  required,
  className,
  children,
}: FormFieldProps) {
  const id = React.useId()
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const describedBy = [description && descriptionId, error && errorId]
    .filter(Boolean)
    .join(" ")

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden className="-ml-1 text-destructive">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        required,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
      })}
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
