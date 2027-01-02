const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "incidentdesk_token";

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota/availability errors.
  }
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function apiRequest(path, options = {}) {
  if (!API_BASE) {
    throw new ApiError(
      0,
      "CONFIG_ERROR",
      "VITE_API_URL is not configured.",
    );
  }

  const { method = "GET", body, signal, skipAuthRedirect = false } = options;
  const headers = { Accept: "application/json" };
  const token = getStoredToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the IncidentDesk API. Check that the server is running.",
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errBody = payload && payload.error ? payload.error : null;
    const apiError = new ApiError(
      response.status,
      errBody?.code || "REQUEST_FAILED",
      errBody?.message || `Request failed with status ${response.status}.`,
      errBody?.details,
    );

    if (response.status === 401 && !skipAuthRedirect && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw apiError;
  }

  return payload;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: "POST", body }),
  patch: (path, body, options) =>
    apiRequest(path, { ...options, method: "PATCH", body }),
};

export function fieldErrorsMap(details) {
  const map = {};
  if (Array.isArray(details)) {
    for (const item of details) {
      if (item && item.field && item.message && !map[item.field]) {
        map[item.field] = item.message;
      }
    }
  }
  return map;
}
