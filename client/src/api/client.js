const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

export async function apiRequest(path, { method = "GET", body, authenticated = true } = {}) {
  if (!API_URL) {
    throw new Error("VITE_API_URL is not configured.");
  }

  const headers = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (authenticated) {
    const token = window.localStorage.getItem("incidentdesk_token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.error?.message || "The request could not be completed.");
    error.status = response.status;
    error.code = data.error?.code;
    throw error;
  }

  return data;
}
