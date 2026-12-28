import { API_URL } from "./config.js";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let tokenGetter = () => null;

// The login provider tells the API helper where to find the current token
export const setTokenGetter = (getter) => {
  tokenGetter = getter;
};

// Sends a request to the backend. Throws ApiError with the backend's own message.
export async function api(path, { method = "GET", body, formData, token } = {}) {
  const headers = {};
  const authToken = token ?? tokenGetter();

  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let payload;

  if (formData) {
    payload = formData; // the browser sets the multipart header itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError("Could not reach the server", 0, null);
  }

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || (data && data.success === false)) {
    if (response.status === 401 && authToken) {
      window.dispatchEvent(new Event("airbnb:unauthorized"));
    }

    throw new ApiError((data && data.message) || "Something went wrong", response.status, data);
  }

  return data;
}
