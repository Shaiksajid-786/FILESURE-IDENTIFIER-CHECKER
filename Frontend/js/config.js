/**
 * Centralized frontend configuration for FileSure.
 * Values mirror the existing Django API contract without modifying the backend.
 */
export const CONFIG = Object.freeze({
  API_BASE_URL: "http://127.0.0.1:8000",
  VALIDATE_ENDPOINT: "/api/validate/",
  MAX_IDENTIFIERS: 100,
  REQUEST_TIMEOUT_MS: 15000,
  ALLOWED_ORIGINS_HINT: "http://127.0.0.1:5500 or http://localhost:5500",
});
