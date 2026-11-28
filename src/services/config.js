/**
 * API configuration.
 * When the ASP.NET Core backend is ready:
 *   1. set USE_MOCKS = false
 *   2. set API_BASE_URL to the API origin (e.g. "https://api.padelyard.com/api")
 * Nothing else in the frontend changes — every page talks to src/services/*.service.js only.
 * The full endpoint contract lives in docs/API_CONTRACT.md.
 */
export const config = {
  API_BASE_URL: window.PY_API_BASE_URL || "/api",
  USE_MOCKS: window.PY_USE_MOCKS ?? true,
  MOCK_LATENCY_MS: 250,
  WHATSAPP_NUMBER: "201090101765",
};
