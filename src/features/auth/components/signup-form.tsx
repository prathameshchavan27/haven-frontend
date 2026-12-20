import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { applyServerFieldErrors } from "@/lib/form-errors"

import { getSignupError } from "../api/auth-errors"
import { useAuth } from "../hooks/auth-context"
import { signupSchema, type SignupValues } from "../schemas"
import { PasswordInput } from "./password-input"

interface SignupFormProps {
  onLoggedIn: () => void
  /** The account exists but logging in failed; ask the user to log in. */
  onNeedsLogin: (email: string) => void
}

export function SignupForm({ onLoggedIn, onNeedsLogin }: SignupFormProps) {
  const { signup, login } = useAuth()
  const [formError, setFormError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { username: "", email: "", password: "" },
  })

  async function onSubmit(values: SignupValues) {
    setFormError(null)
    try {
      await signup(values)
    } catch (error) {
      if (applyServerFieldErrors(error, setError, ["username", "email", "password"])) return
      const signupError = getSignupError(error)
      if (signupError.field) {
        setError(signupError.field, { message: signupError.message }, { shouldFocus: true })
      } else {
        setFormError(signupError.message)
      }
      return
    }

    try {
      // Signup doesn't start a session, so log in with the same details.
      await login({ email: values.email, password: values.password })
    } catch {
      onNeedsLogin(values.email)
      return
    }
    toast.success(`Welcome to Haven, ${values.username}!`)
    onLoggedIn()
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {formError && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FormField
        label="Username"
        description="This is how other travellers will see you."
        error={errors.username?.message}
      >
        {(control) => (
          <Input autoComplete="username" autoFocus {...control} {...register("username")} />
        )}
      </FormField>

      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            {...control}
            {...register("email")}
          />
        )}
      </FormField>

      <FormField label="Password" description="At least 8 characters." error={errors.password?.message}>
        {(control) => (
          <PasswordInput autoComplete="new-password" {...control} {...register("password")} />
        )}
      </FormField>

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Spinner aria-hidden />}
        {isSubmitting ? "Creating account…" : "Create account"}
      </Button>
    </form>
  )
}
