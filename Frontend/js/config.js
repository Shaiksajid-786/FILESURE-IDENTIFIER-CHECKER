/**
 * Centralized frontend configuration for FileSure.
 * Values mirror the existing Django API contract without modifying the backend.
 */
export const CONFIG = Object.freeze({
  API_BASE_URL: "https://filesure-identifier-checker.onrender.com",
  VALIDATE_ENDPOINT: "/api/validate/",
  MAX_IDENTIFIERS: 100,
  REQUEST_TIMEOUT_MS: 60000,
  ALLOWED_ORIGINS_HINT: "https://filesure-frontend.onrender.com",
  API_BASE_URL: "https://filesure-backend-95it.onrender.com",
});