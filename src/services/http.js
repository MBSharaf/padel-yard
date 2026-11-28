/**
 * HTTP client. Same signature whether talking to the mock server or ASP.NET Core.
 * Errors are normalized to ApiError { status, code, message } — matching ASP.NET ProblemDetails
 * (`title`, `detail`, `status`, `errors`).
 */
import { config } from "./config.js";
import { selectors, actions } from "../core/store.js";
import { handleMock } from "../mocks/server.js";

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function toQuery(params) {
  const entries = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== "" && v !== "all");
  return entries.length ? "?" + new URLSearchParams(entries).toString() : "";
}

async function request(method, path, { params, body } = {}) {
  const url = path + toQuery(params);

  if (config.USE_MOCKS) {
    await new Promise((r) => setTimeout(r, config.MOCK_LATENCY_MS));
    const res = handleMock(method, url, body, selectors.user());
    if (res.status >= 400) throw new ApiError(res.status, res.body?.code, res.body?.detail || res.body?.title);
    return structuredClone(res.body);
  }

  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = selectors.token();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(config.API_BASE_URL + url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) actions.signOut();
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.code, data?.detail || data?.title || res.statusText, data?.errors);
  return data;
}

export const http = {
  get: (path, params) => request("GET", path, { params }),
  post: (path, body) => request("POST", path, { body }),
  put: (path, body) => request("PUT", path, { body }),
  patch: (path, body) => request("PATCH", path, { body }),
  del: (path) => request("DELETE", path),
};
