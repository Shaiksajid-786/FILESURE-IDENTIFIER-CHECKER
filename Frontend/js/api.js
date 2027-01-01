import { CONFIG } from "./config.js";

/**
 * Custom error class preserving structured backend/network metadata.
 */
export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{ type: "validation" | "http" | "network" | "timeout" | "invalid_response", status?: number, details?: string[], reachable: boolean }} meta
   */
  constructor(message, meta) {
    super(message);
    this.name = "ApiError";
    this.type = meta.type;
    this.status = meta.status ?? null;
    this.details = Array.isArray(meta.details) ? meta.details : [];
    this.reachable = Boolean(meta.reachable);
  }
}

/**
 * Flatten DRF serializer error payloads into readable strings.
 * @param {unknown} errors
 * @returns {string[]}
 */
function flattenSerializerErrors(errors) {
  if (!errors || typeof errors !== "object") {
    return [];
  }

  const messages = [];
  for (const [field, value] of Object.entries(errors)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "string") {
          messages.push(item);
        } else if (item && typeof item === "object") {
          messages.push(...flattenSerializerErrors(item));
        }
      }
    } else if (typeof value === "string") {
      messages.push(`${field}: ${value}`);
    } else if (value && typeof value === "object") {
      messages.push(...flattenSerializerErrors(value));
    }
  }
  return messages;
}

/**
 * Detect whether a response body snippet looks like an HTML document/page.
 * @param {string} contentType
 * @param {string} bodyText
 * @returns {boolean}
 */
function looksLikeHtml(contentType, bodyText) {
  if (contentType.includes("text/html")) {
    return true;
  }
  const head = bodyText.trimStart().slice(0, 120).toLowerCase();
  return head.startsWith("<!doctype html") || head.startsWith("<html");
}

/**
 * Validate a batch of CIN / LLPIN identifiers against the Django API.
 *
 * @param {string[]} identifiers
 * @returns {Promise<object>} Full verified JSON payload returned by the API
 */
export async function validateIdentifiers(identifiers) {
  const url = `${CONFIG.API_BASE_URL}${CONFIG.VALIDATE_ENDPOINT}`;
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ identifiers }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err && err.name === "AbortError") {
      throw new ApiError(
        `Request timed out after ${Math.round(CONFIG.REQUEST_TIMEOUT_MS / 1000)} seconds while contacting ${url}. If the backend is waking up on Render, please retry in a moment.`,
        { type: "timeout", reachable: false }
      );
    }

    throw new ApiError(
      `Unable to reach the Django API at ${url}. Verify that the backend service is running and allows requests from this origin (${CONFIG.ALLOWED_ORIGINS_HINT}).`,
      { type: "network", reachable: false }
    );
  } finally {
    window.clearTimeout(timerId);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const isJsonContentType =
    contentType.includes("application/json") || contentType.includes("+json");

  if (!isJsonContentType) {
    let preview = "";
    try {
      preview = await response.text();
    } catch {
      preview = "";
    }

    const isHtml = looksLikeHtml(contentType, preview);

    if (!response.ok) {
      const gatewayUnavailable = response.status === 502 || response.status === 503 || response.status === 504;
      throw new ApiError(
        isHtml
          ? `The server returned an HTML error page (HTTP ${response.status}) instead of JSON. Please check the backend service status.`
          : `The backend returned a non-JSON error response (HTTP ${response.status}).`,
        {
          type: "http",
          status: response.status,
          reachable: !gatewayUnavailable,
        }
      );
    }

    throw new ApiError(
      isHtml
        ? `Received an HTML page (HTTP ${response.status}) instead of JSON from ${url}. Check that the deployed frontend points to the backend API URL rather than the static frontend site.`
        : `Received a non-JSON response (HTTP ${response.status}) from the backend.`,
      {
        type: "invalid_response",
        status: response.status,
        reachable: false,
      }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      `Received malformed JSON (HTTP ${response.status}) from the backend.`,
      { type: "invalid_response", status: response.status, reachable: true }
    );
  }

  if (response.status === 400 && payload && payload.success === false) {
    const details = flattenSerializerErrors(payload.errors);
    throw new ApiError(
      details[0] || "The request was rejected by the API validation rules.",
      {
        type: "validation",
        status: 400,
        details,
        reachable: true,
      }
    );
  }

  if (!response.ok) {
    const backendMessage =
      payload && typeof payload.message === "string" && payload.message.trim()
        ? payload.message.trim()
        : payload && typeof payload.detail === "string" && payload.detail.trim()
          ? payload.detail.trim()
          : `The backend responded with HTTP ${response.status}. Please check the Django server logs.`;

    throw new ApiError(backendMessage, {
      type: "http",
      status: response.status,
      reachable: true,
    });
  }

  if (
    !payload ||
    payload.success !== true ||
    !payload.data ||
    !payload.data.summary ||
    !Array.isArray(payload.data.results)
  ) {
    throw new ApiError(
      "The backend returned an unexpected response structure.",
      {
        type: "invalid_response",
        status: response.status,
        reachable: true,
      }
    );
  }

  return payload;
}
