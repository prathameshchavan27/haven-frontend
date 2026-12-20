import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

// The refresh token is an HttpOnly cookie scoped to /api/v1/auth, so requests
// must send credentials. The access token is kept in memory only.
export const apiClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
  withCredentials: true,
});

// Separate instance so a failed refresh never re-enters the retry interceptor.
const refreshClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
});

let accessToken: string | null = null;
let refreshRequest: Promise<string | null> | null = null;
const sessionExpiredListeners = new Set<() => void>();

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** Called when a refresh fails after a 401, i.e. the user must log in again. */
export function onSessionExpired(listener: () => void) {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function isAuthRejection(error: unknown) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return status === 401 || status === 403;
}

/**
 * Trades the refresh cookie for a new access token. Concurrent callers share
 * one request. Resolves to null when there is no valid session; rejects on
 * network or server errors so callers don't mistake an outage for a logout.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshRequest ??= refreshClient
    .post<{ accessToken?: string } | "">("/v1/auth/refresh")
    // Without a cookie the backend answers 200 with an empty body.
    .then(({ data }) => (data && data.accessToken) || null)
    .catch((error: unknown) => {
      if (isAuthRejection(error)) return null;
      throw error;
    })
    .then((token) => {
      accessToken = token;
      return token;
    })
    .finally(() => {
      refreshRequest = null;
    });

  return refreshRequest;
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

type RetryableRequest = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as RetryableRequest | undefined;

  // An expired or invalid access token comes back as 401. Auth endpoints
  // also use 401 for wrong credentials, so they are never retried.
  // Guests have no session to refresh, so their 401s go straight through.
  if (
    error.response?.status !== 401 ||
    !request ||
    !request.headers.Authorization ||
    request._retried ||
    request.url?.startsWith("/v1/auth/")
  ) {
    throw error;
  }

  request._retried = true;
  const token = await refreshAccessToken().catch(() => {
    throw error;
  });

  if (!token) {
    sessionExpiredListeners.forEach((listener) => listener());
    throw error;
  }

  request.headers.Authorization = `Bearer ${token}`;
  return apiClient(request);
});
