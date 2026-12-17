import {
  getApiErrorMessage,
  getErrorCode,
  getErrorStatus,
  getServerMessage,
} from "@/lib/api-error"

export function getLoginErrorMessage(error: unknown) {
  // The backend's 401 message can reveal whether the email exists, so it is
  // replaced with one message for both cases.
  if (getErrorStatus(error) === 401) {
    return "That email and password don't match. Please try again."
  }
  if (getErrorStatus(error) === 400) {
    return "Enter your email and password."
  }
  return getApiErrorMessage(error)
}

export type SignupError =
  | { field: "email"; message: string }
  | { field: null; message: string }

export function isDuplicateEmailError(error: unknown) {
  // Current backend: 409 SIGNUP_CONFLICT. Older builds sent a 401 "already exists".
  return (
    (getErrorStatus(error) === 409 && getErrorCode(error) === "SIGNUP_CONFLICT") ||
    (getErrorStatus(error) === 401 && /already ex/i.test(getServerMessage(error) ?? ""))
  )
}

export function getSignupError(error: unknown): SignupError {
  if (isDuplicateEmailError(error)) {
    return {
      field: "email",
      message: "An account with this email may already exist. Try logging in instead.",
    }
  }
  if (getErrorStatus(error) === 400) {
    return { field: null, message: "Please check the highlighted fields and try again." }
  }
  return { field: null, message: getApiErrorMessage(error) }
}
