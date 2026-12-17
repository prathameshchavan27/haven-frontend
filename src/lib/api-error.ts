import axios from "axios";

export const GENERIC_ERROR = "Something went wrong. Please try again.";

/**
 * The backend's JWT filter turns unhandled server errors into an empty 200,
 * so a success status alone doesn't mean the request worked.
 */
export class UnexpectedResponseError extends Error {
  constructor() {
    super("The server returned an empty or unexpected response.");
    this.name = "UnexpectedResponseError";
  }
}

export function assertResponse<T>(data: T, isValid: (data: T) => boolean): T {
  if (data === null || data === undefined || (data as unknown) === "" || !isValid(data)) {
    throw new UnexpectedResponseError();
  }
  return data;
}

export function getErrorStatus(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

/** Haven's machine-readable code, e.g. "VALIDATION_FAILED" or "SIGNUP_CONFLICT". */
export function getErrorCode(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  const code = (error.response?.data as { errorCode?: unknown } | undefined)?.errorCode;
  return typeof code === "string" ? code : undefined;
}

/**
 * Per-field messages from a 400 VALIDATION_FAILED response, keyed by the
 * request's field name. Empty when the response has none.
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) return {};
  const list = (error.response.data as { fieldErrors?: unknown } | undefined)?.fieldErrors;
  if (!Array.isArray(list)) return {};
  const result: Record<string, string> = {};
  for (const item of list) {
    const { field, message } = (item ?? {}) as { field?: unknown; message?: unknown };
    if (typeof field === "string" && typeof message === "string" && !(field in result)) {
      result[field] = message;
    }
  }
  return result;
}

/** Seconds from a 429's Retry-After header, when it has one. */
export function getRetryAfterSeconds(error: unknown): number | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  const header = error.response?.headers?.["retry-after"];
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

function formatWait(seconds: number | undefined) {
  if (!seconds) return "a minute";
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

/** Haven returns `{ error }` for auth failures and `{ errorDescription }` otherwise. */
export function getServerMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  const data = error.response?.data as
    | { error?: unknown; errorDescription?: unknown }
    | undefined;
  if (typeof data?.error === "string") return data.error;
  if (typeof data?.errorDescription === "string") return data.errorDescription;
  return undefined;
}

/**
 * A message for failures that aren't specific to the action: timeouts, no
 * connection and rate limits. Anything else gets `fallback`, because the
 * backend's messages contain internal IDs and aren't written for users.
 */
export function getApiErrorMessage(error: unknown, fallback = GENERIC_ERROR) {
  if (!axios.isAxiosError(error)) return fallback;
  if (error.code === "ECONNABORTED") {
    return "Haven took too long to respond. Please try again.";
  }
  if (!error.response) {
    return "Can't reach Haven right now. Check your connection and try again.";
  }
  if (error.response.status === 429) {
    return `Too many attempts. Please wait ${formatWait(getRetryAfterSeconds(error))} and try again.`;
  }
  return fallback;
}
