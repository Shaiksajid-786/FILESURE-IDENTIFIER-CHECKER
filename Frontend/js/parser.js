import { CONFIG } from "./config.js";

/**
 * Core header columns emitted by FileSure's CSV exporter.
 * Requiring "identifier" plus at least 3 of these reliably identifies
 * a FileSure exported-results CSV even if columns are reordered or
 * an optional column is removed.
 */
const FILESURE_CORE_HEADERS = Object.freeze([
  "normalized_identifier",
  "identifier_type",
  "is_valid",
  "errors",
]);

const FILESURE_ALL_HEADERS = new Set([
  "identifier",
  "normalized_identifier",
  "identifier_type",
  "is_valid",
  "entity_type",
  "listing_status",
  "industry_code",
  "state_code",
  "state",
  "incorporation_year",
  "company_type_code",
  "company_type",
  "registration_number",
  "letter_series",
  "serial_number",
  "information_note",
  "errors",
  // Structured dataset headers (e.g. reference test CSVs containing an `identifier` column)
  "record_id",
  "entity_name",
  "registration_state",
  "registration_year",
  "expected_status",
  "validation_reason",
  "data_source",
]);

/**
 * Parse text into RFC 4180 CSV rows, preserving quoted commas,
 * escaped quotes (""), and embedded newlines.
 *
 * Each cell records whether it was enclosed in double quotes so
 * non-CSV plain text pastes can still split unquoted semicolons/tabs.
 *
 * @param {string} text
 * @returns {Array<Array<{ value: string, quoted: boolean }>>}
 */
function parseCsvRows(text) {
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;
  let wasQuoted = false;
  let fieldStarted = false;

  const pushField = () => {
    currentRow.push({ value: currentField, quoted: wasQuoted });
    currentField = "";
    wasQuoted = false;
    fieldStarted = false;
  };

  const pushRow = () => {
    pushField();
    const hasContent = currentRow.some((cell) => cell.value.trim().length > 0);
    if (hasContent) {
      rows.push(currentRow);
    }
    currentRow = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"' && !fieldStarted) {
      inQuotes = true;
      wasQuoted = true;
      fieldStarted = true;
      continue;
    }

    if (ch === '"' && currentField.trim().length === 0) {
      // Allow leading whitespace before an opening quote in CSV cells.
      currentField = "";
      inQuotes = true;
      wasQuoted = true;
      fieldStarted = true;
      continue;
    }

    if (ch === ",") {
      pushField();
      continue;
    }

    if (ch === "\r") {
      if (text[i + 1] === "\n") {
        i += 1;
      }
      pushRow();
      continue;
    }

    if (ch === "\n") {
      pushRow();
      continue;
    }

    if (!fieldStarted && (ch === " " || ch === "\t")) {
      currentField += ch;
      continue;
    }

    fieldStarted = true;
    currentField += ch;
  }

  // Flush final row if there is any pending field data.
  if (currentRow.length > 0 || currentField.length > 0 || wasQuoted) {
    pushRow();
  }

  return rows;
}

/**
 * Check whether the first row matches a FileSure exported-results CSV header
 * and return the zero-based index of the `identifier` column, or -1 if not.
 *
 * @param {Array<{ value: string, quoted: boolean }>} headerRow
 * @returns {number}
 */
function findFileSureIdentifierColumn(headerRow) {
  if (!Array.isArray(headerRow) || headerRow.length < 2) {
    return -1;
  }

  const normalized = headerRow.map((cell) => cell.value.trim().toLowerCase());
  const identifierIndex = normalized.indexOf("identifier");
  if (identifierIndex === -1) {
    return -1;
  }

  let coreMatches = 0;
  for (const col of FILESURE_CORE_HEADERS) {
    if (normalized.includes(col)) {
      coreMatches += 1;
    }
  }

  const knownMatches = normalized.filter((col) => FILESURE_ALL_HEADERS.has(col)).length;

  // Match FileSure exported-results CSVs or structured multi-column identifier datasets.
  if (coreMatches >= 3 && knownMatches >= 4) {
    return identifierIndex;
  }

  const hasDatasetMarker =
    normalized.includes("record_id") ||
    normalized.includes("expected_status") ||
    normalized.includes("entity_name");

  return hasDatasetMarker && knownMatches >= 3 ? identifierIndex : -1;
}

/**
 * Format an identifier for display in the textarea so values containing
 * commas, quotes, or newlines survive re-parsing identically.
 *
 * @param {string} value
 * @returns {string}
 */
export function formatIdentifierForTextarea(value) {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Parse raw textarea text or imported CSV/TXT content into identifier tokens.
 *
 * - FileSure exported-results CSV: detects the header row and extracts ONLY
 *   values from the `identifier` column, preserving original values and
 *   ignoring all other columns (including headers, decoded details, errors).
 * - Simple CSV / plain text: handles quoted values with commas and supports
 *   one identifier per row as well as comma-, semicolon-, or tab-separated pastes.
 *
 * Intentionally does NOT reject malformed identifiers so the Django backend
 * remains the single authoritative source for validation.
 *
 * @param {string} rawText
 * @returns {{
 *   identifiers: string[],
 *   totalCount: number,
 *   uniqueCount: number,
 *   duplicateCount: number,
 *   exceedsLimit: boolean,
 *   sourceFormat: "filesure_csv" | "plain"
 * }}
 */
export function parseIdentifiers(rawText) {
  if (typeof rawText !== "string") {
    return {
      identifiers: [],
      totalCount: 0,
      uniqueCount: 0,
      duplicateCount: 0,
      exceedsLimit: false,
      sourceFormat: "plain",
    };
  }

  // Strip optional UTF-8 BOM.
  const cleaned = rawText.replace(/^\uFEFF/, "");
  if (cleaned.trim().length === 0) {
    return {
      identifiers: [],
      totalCount: 0,
      uniqueCount: 0,
      duplicateCount: 0,
      exceedsLimit: false,
      sourceFormat: "plain",
    };
  }

  const rows = parseCsvRows(cleaned);
  let tokens = [];
  let sourceFormat = "plain";

  if (rows.length > 0) {
    const identifierColIndex = findFileSureIdentifierColumn(rows[0]);

    if (identifierColIndex !== -1) {
      sourceFormat = "filesure_csv";
      for (let r = 1; r < rows.length; r += 1) {
        const cell = rows[r][identifierColIndex];
        if (!cell) continue;
        const value = cell.value.trim();
        if (value.length > 0) {
          tokens.push(value);
        }
      }
    } else {
      for (const row of rows) {
        for (const cell of row) {
          if (cell.quoted) {
            const value = cell.value.trim();
            if (value.length > 0) {
              tokens.push(value);
            }
          } else {
            const parts = cell.value
              .split(/[;\t]+/)
              .map((entry) => entry.trim())
              .filter((entry) => entry.length > 0);
            tokens.push(...parts);
          }
        }
      }
    }
  }

  const normalizedSeen = new Set();
  let duplicateCount = 0;

  for (const token of tokens) {
    const key = token.toUpperCase();
    if (normalizedSeen.has(key)) {
      duplicateCount += 1;
    } else {
      normalizedSeen.add(key);
    }
  }

  return {
    identifiers: tokens,
    totalCount: tokens.length,
    uniqueCount: normalizedSeen.size,
    duplicateCount,
    exceedsLimit: tokens.length > CONFIG.MAX_IDENTIFIERS,
    sourceFormat,
  };
}
