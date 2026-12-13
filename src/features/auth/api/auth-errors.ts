import { getApiErrorMessage, getErrorStatus, getServerMessage } from "@/lib/api-error"

export function getLoginErrorMessage(error: unknown) {
  // The backend's 401 message can reveal whether the email exists, so it is
  // replaced with one message for both cases.
  if (getErrorStatus(error) === 401) {
    return "That email and password don't match. Please try again."
  }
  return getApiErrorMessage(error)
}

export type SignupError =
  | { field: "email"; message: string }
  | { field: null; message: string }

export function getSignupError(error: unknown): SignupError {
  // A duplicate email comes back as a 401 with an "already exits" message.
  if (
    getErrorStatus(error) === 401 &&
    /already ex/i.test(getServerMessage(error) ?? "")
  ) {
    return {
      field: "email",
      message: "An account with this email already exists. Try logging in.",
    }
  }
  return { field: null, message: getApiErrorMessage(error) }
}
