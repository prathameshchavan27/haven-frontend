import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { useForm } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

import { getLoginErrorMessage } from "../api/auth-errors"
import { useAuth } from "../hooks/auth-context"
import { PasswordInput } from "./password-input"
import { loginSchema, type LoginValues } from "../schemas"

interface LoginFormProps {
  defaultEmail?: string
  /** Shown above the form, e.g. after signing up. */
  notice?: string
  onLoggedIn: () => void
}

export function LoginForm({ defaultEmail = "", notice, onLoggedIn }: LoginFormProps) {
  const { login } = useAuth()
  const [formError, setFormError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: "" },
  })

  async function onSubmit(values: LoginValues) {
    setFormError(null)
    try {
      await login(values)
    } catch (error) {
      setFormError(getLoginErrorMessage(error))
      setFocus("password")
      return
    }
    onLoggedIn()
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {notice && !formError && (
        <Alert variant="success">
          <CircleCheckIcon aria-hidden />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      {formError && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus={!defaultEmail}
            {...control}
            {...register("email")}
          />
        )}
      </FormField>

      <FormField label="Password" error={errors.password?.message}>
        {(control) => (
          <PasswordInput
            autoComplete="current-password"
            autoFocus={Boolean(defaultEmail)}
            {...control}
            {...register("password")}
          />
        )}
      </FormField>

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Spinner aria-hidden />}
        {isSubmitting ? "Logging in…" : "Log in"}
      </Button>
    </form>
  )
}
