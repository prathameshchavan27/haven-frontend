import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { Link, useLocation } from "react-router-dom"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

import { getLoginErrorMessage } from "../api/auth-errors"
import { AuthLayout } from "../components/auth-layout"
import { PasswordInput } from "../components/password-input"
import type { RedirectState } from "../components/route-guards"
import { useAuth } from "../hooks/auth-context"
import { loginSchema, type LoginValues } from "../schemas"

export interface LoginPageState extends RedirectState {
  email?: string
  notice?: string
}

export function LoginPage() {
  const { login } = useAuth()
  const location = useLocation()
  const state = location.state as LoginPageState | null
  const [formError, setFormError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: state?.email ?? "", password: "" },
  })

  async function onSubmit(values: LoginValues) {
    setFormError(null)
    try {
      // On success PublicOnlyRoute redirects to where the user was going.
      await login(values)
    } catch (error) {
      setFormError(getLoginErrorMessage(error))
      setFocus("password")
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Log in to plan trips, join pools and keep your itineraries in one place."
      footer={
        <p>
          New to Haven?{" "}
          <Link
            to="/signup"
            state={state?.from ? { from: state.from } : undefined}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {state?.notice && !formError && (
          <Alert variant="success">
            <CircleCheckIcon aria-hidden />
            <AlertDescription>{state.notice}</AlertDescription>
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
              autoFocus={!state?.email}
              {...control}
              {...register("email")}
            />
          )}
        </FormField>

        <FormField label="Password" error={errors.password?.message}>
          {(control) => (
            <PasswordInput
              autoComplete="current-password"
              autoFocus={Boolean(state?.email)}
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
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthLayout>
  )
}
