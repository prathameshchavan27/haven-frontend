import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

import { applyServerFieldErrors } from "@/lib/form-errors"

import { getSignupError } from "../api/auth-errors"
import { AuthLayout } from "../components/auth-layout"
import { PasswordInput } from "../components/password-input"
import type { RedirectState } from "../components/route-guards"
import { useAuth } from "../hooks/auth-context"
import { signupSchema, type SignupValues } from "../schemas"
import type { LoginPageState } from "./login-page"

export function SignupPage() {
  const { signup, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const from = (location.state as RedirectState | null)?.from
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
      const signupError = getSignupError(error)
      if (
        applyServerFieldErrors(error, setError, ["username", "email", "password"])
      ) {
        return
      }
      if (signupError.field) {
        setError(
          signupError.field,
          { message: signupError.message },
          { shouldFocus: true }
        )
      } else {
        setFormError(signupError.message)
      }
      return
    }

    try {
      // Signup doesn't start a session, so log in with the same details.
      await login({ email: values.email, password: values.password })
      toast.success(`Welcome to Haven, ${values.username}!`)
    } catch {
      navigate("/login", {
        replace: true,
        state: {
          from,
          email: values.email,
          notice: "Your account is ready. Log in to continue.",
        } satisfies LoginPageState,
      })
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Join Haven to plan trips, share rides and meet fellow travellers."
      footer={
        <p>
          Already have an account?{" "}
          <Link
            to="/login"
            state={from ? { from } : undefined}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </p>
      }
    >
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
            <Input
              autoComplete="username"
              autoFocus
              {...control}
              {...register("username")}
            />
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

        <FormField
          label="Password"
          description="At least 8 characters."
          error={errors.password?.message}
        >
          {(control) => (
            <PasswordInput
              autoComplete="new-password"
              {...control}
              {...register("password")}
            />
          )}
        </FormField>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting && <Spinner aria-hidden />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  )
}
