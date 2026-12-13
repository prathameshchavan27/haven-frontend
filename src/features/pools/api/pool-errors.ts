import axios from "axios"

import { getApiErrorMessage, getErrorStatus, getServerMessage } from "@/lib/api-error"

export type JoinError =
  | { kind: "already-joined"; message: string }
  | { kind: "closed"; message: string }
  | { kind: "seats"; message: string }
  | { kind: "other"; message: string }

/** The backend answers rule violations with a 409 and a plain-English description. */
export function getJoinError(error: unknown): JoinError {
  if (getErrorStatus(error) === 409) {
    const message = getServerMessage(error) ?? ""
    if (/already joined/i.test(message)) {
      return {
        kind: "already-joined",
        message: "You've already asked to join this pool.",
      }
    }
    if (/not open/i.test(message)) {
      return {
        kind: "closed",
        message: "This pool isn't taking requests any more.",
      }
    }
    if (/not enough seats/i.test(message)) {
      return {
        kind: "seats",
        message: "There aren't enough free seats for that many people. Try fewer seats.",
      }
    }
  }
  return {
    kind: "other",
    message: getApiErrorMessage(error, "We couldn't send your request. Please try again."),
  }
}

export type CreatePoolError =
  | { field: "hostelId"; message: string }
  | { field: null; message: string }

/** The backend currently requires a hostel and answers 404 without one. */
export function getCreatePoolError(error: unknown, hostelId: string): CreatePoolError {
  const code = (axios.isAxiosError(error) && (error.response?.data as { errorCode?: unknown } | undefined)?.errorCode) || ""
  if (getErrorStatus(error) === 404 && /HOSTEL/i.test(String(code))) {
    return {
      field: "hostelId",
      message: hostelId
        ? "That hostel couldn't be found. Choose another one."
        : "Choose a hostel. Pools without one aren't supported yet.",
    }
  }
  return {
    field: null,
    message: getApiErrorMessage(error, "We couldn't create the pool. Please try again."),
  }
}

export function getApproveErrorMessage(error: unknown) {
  if (getErrorStatus(error) === 409) {
    const message = getServerMessage(error) ?? ""
    if (/already processed/i.test(message)) return "This request was already handled."
    if (/not open/i.test(message)) return "The pool isn't open, so no more requests can be approved."
    if (/not enough seats/i.test(message)) return "There aren't enough free seats for this request."
  }
  return getApiErrorMessage(error, "We couldn't approve this request. Please try again.")
}

export function getCancelErrorMessage(error: unknown) {
  if (getErrorStatus(error) === 409 && /already cancelled/i.test(getServerMessage(error) ?? "")) {
    return "This request was already cancelled."
  }
  return getApiErrorMessage(error, "We couldn't cancel your request. Please try again.")
}
