import { CONFIG } from "./config.js";
import { validateIdentifiers, ApiError } from "./api.js";
import { parseIdentifiers, formatIdentifierForTextarea } from "./parser.js";
import {
  getElements,
  setApiStatus,
  showAlert,
  hideAlert,
  updateInputCounter,
  setLoadingState,
  setImportStatus,
  renderSummary,
  clearResultsView,
  renderResultsTable,
  openDetailDialog,
  updateFilterPills,
  exportResultsAsCsv,
  exportPayloadAsJson,
} from "./ui.js";

const state = {
  apiPayload: null,
  activeFilter: "all",
  searchQuery: "",
  isLoading: false,
  selectedItem: null,
  lastFocusedTrigger: null,
};

const dom = getElements();

/**
 * Format current local time for verified API timestamps.
 * @returns {string}
 */
function formatLocalTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/**
 * Filter the stored API results using the active pill and search query.
 * @returns {object[]}
 */
function getFilteredResults() {
  const results = state.apiPayload?.data?.results ?? [];
  const query = state.searchQuery.trim().toLowerCase();

  return results.filter((item) => {
    if (state.activeFilter === "valid" && !item.is_valid) return false;
    if (state.activeFilter === "invalid" && item.is_valid) return false;
    if (state.activeFilter === "CIN" && item.identifier_type !== "CIN") return false;
    if (state.activeFilter === "LLPIN" && item.identifier_type !== "LLPIN") return false;

    if (!query) return true;

    const d = item.details || {};
    const searchable = [
      item.identifier,
      item.normalized_identifier,
      item.identifier_type,
      item.is_valid ? "valid" : "invalid",
      d.entity_type,
      d.listing_status,
      d.industry_code,
      d.state_code,
      d.state,
      d.incorporation_year,
      d.company_type_code,
      d.company_type,
      d.registration_number,
      d.letter_series,
      d.serial_number,
      ...(Array.isArray(item.errors) ? item.errors : []),
    ]
      .filter((val) => val !== null && val !== undefined)
      .join(" ")
      .toLowerCase();

    return searchable.includes(query);
  });
}

/**
 * Build a JSON export payload representing the currently displayed results.
 * Returns the unmodified API response when no filter or search is active.
 * @param {object[]} displayedRows
 * @returns {object}
 */
function buildDisplayedExportPayload(displayedRows) {
  const fullResults = state.apiPayload.data.results;
  const isFiltered =
    displayedRows.length !== fullResults.length ||
    state.activeFilter !== "all" ||
    state.searchQuery.trim().length > 0;

  if (!isFiltered) {
    return state.apiPayload;
  }

  const validCount = displayedRows.filter((item) => item.is_valid).length;
  return {
    success: state.apiPayload.success,
    message: state.apiPayload.message,
    data: {
      summary: {
        total: displayedRows.length,
        valid: validCount,
        invalid: displayedRows.length - validCount,
        companies: displayedRows.filter(
          (item) => item.identifier_type === "CIN" && item.is_valid
        ).length,
        llps: displayedRows.filter(
          (item) => item.identifier_type === "LLPIN" && item.is_valid
        ).length,
      },
      results: displayedRows,
    },
  };
}

/**
 * Re-render the table according to current filter and search state.
 */
function refreshTable() {
  if (!state.apiPayload) return;
  const total = state.apiPayload.data.results.length;
  const filtered = getFilteredResults();

  dom.exportCsvBtn.disabled = filtered.length === 0;
  dom.exportJsonBtn.disabled = filtered.length === 0;

  renderResultsTable(dom, filtered, total, (item, triggerEl) => {
    state.selectedItem = item;
    state.lastFocusedTrigger = triggerEl;
    openDetailDialog(dom, item);
  });
}

/**
 * Handle live counter updates whenever textarea content changes.
 */
function syncCounter() {
  const parsed = parseIdentifiers(dom.textarea.value);
  updateInputCounter(dom, parsed);
  return parsed;
}

/**
 * Restore focus after the modal dialog closes (works for buttons, Esc, and closedby light-dismiss).
 */
function handleDialogClosed() {
  if (state.lastFocusedTrigger && typeof state.lastFocusedTrigger.focus === "function") {
    state.lastFocusedTrigger.focus();
  }
  state.lastFocusedTrigger = null;
  state.selectedItem = null;
}

/**
 * Close the detail modal programmatically.
 */
function closeDetailDialog() {
  if (dom.dialog.open) {
    if (typeof dom.dialog.close === "function") {
      dom.dialog.close();
    } else {
      dom.dialog.removeAttribute("open");
      handleDialogClosed();
    }
  } else {
    handleDialogClosed();
  }
}

/**
 * Submit parsed identifiers to the Django API.
 * @param {SubmitEvent} event
 */
async function handleSubmit(event) {
  event.preventDefault();
  if (state.isLoading) return;

  hideAlert(dom);
  const parsed = syncCounter();

  if (parsed.totalCount === 0) {
    showAlert(
      dom,
      "warning",
      "No identifiers entered",
      "Please paste at least one CIN or LLPIN identifier or upload a TXT / CSV file."
    );
    dom.textarea.focus();
    return;
  }

  if (parsed.exceedsLimit) {
    showAlert(
      dom,
      "warning",
      `Limit exceeded (${parsed.totalCount} / ${CONFIG.MAX_IDENTIFIERS})`,
      `The API validates a maximum of ${CONFIG.MAX_IDENTIFIERS} identifiers per request. Please remove ${parsed.totalCount - CONFIG.MAX_IDENTIFIERS} entries and try again.`
    );
    dom.textarea.focus();
    return;
  }

  state.isLoading = true;
  setLoadingState(dom, true);
  setApiStatus(dom, "checking", "Checking API…");

  try {
    const payload = await validateIdentifiers(parsed.identifiers);
    const verifiedTime = formatLocalTime();

    state.apiPayload = payload;
    state.activeFilter = "all";
    state.searchQuery = "";
    dom.searchInput.value = "";
    updateFilterPills(dom, state.activeFilter);

    setApiStatus(dom, "connected", `API Connected · ${verifiedTime}`);
    renderSummary(
      dom,
      payload.data.summary,
      payload.message || "Identifier validation completed.",
      verifiedTime
    );
    refreshTable();

    dom.summarySection.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    const verifiedTime = formatLocalTime();

    if (err instanceof ApiError) {
      if (err.reachable) {
        setApiStatus(dom, "connected", `API Connected · ${verifiedTime}`);
      } else {
        setApiStatus(dom, "unreachable", "API Unreachable");
      }

      const title =
        err.type === "validation"
          ? "Validation request rejected (HTTP 400)"
          : err.type === "timeout"
            ? "Request timed out"
            : err.type === "network"
              ? "Cannot connect to Django API"
              : "Unexpected API error";

      showAlert(
        dom,
        err.type === "validation" ? "warning" : "error",
        title,
        err.details.length > 0 ? "" : err.message,
        err.details
      );
    } else {
      setApiStatus(dom, "unreachable", "API Unreachable");
      showAlert(
        dom,
        "error",
        "Unexpected error",
        "An unexpected client error occurred while processing the request."
      );
    }
  } finally {
    state.isLoading = false;
    setLoadingState(dom, false);
  }
}

/**
 * Clear textarea, alerts, import status, and current validation results.
 */
function handleClear() {
  hideAlert(dom);
  setImportStatus(dom, "");
  dom.textarea.value = "";
  dom.fileImportInput.value = "";
  state.apiPayload = null;
  state.activeFilter = "all";
  state.searchQuery = "";
  updateFilterPills(dom, "all");
  clearResultsView(dom);
  syncCounter();
  dom.textarea.focus();
}

/**
 * Check whether a file is a supported .txt or .csv file.
 * @param {File} file
 * @returns {boolean}
 */
function isSupportedImportFile(file) {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  return (
    name.endsWith(".txt") ||
    name.endsWith(".csv") ||
    type === "text/plain" ||
    type === "text/csv"
  );
}

/**
 * Parse and load a local .txt or .csv file into the input textarea (client-side only).
 * Shared by both the file picker and drag-and-drop zone.
 * @param {File} file
 */
async function processImportedFile(file) {
  if (!file || state.isLoading) return;

  if (!isSupportedImportFile(file)) {
    setImportStatus(dom, "");
    showAlert(
      dom,
      "warning",
      "Unsupported file type",
      `"${file.name}" is not a TXT or CSV file. Please upload a .txt or .csv file.`
    );
    return;
  }

  try {
    const text = await file.text();
    const parsed = parseIdentifiers(text);

    if (parsed.totalCount === 0) {
      setImportStatus(dom, "");
      const emptyMsg =
        parsed.sourceFormat === "filesure_csv"
          ? `No identifier entries were found in the "identifier" column of "${file.name}".`
          : `No identifier entries were found in "${file.name}".`;
      showAlert(dom, "warning", "Empty file", emptyMsg);
      return;
    }

    dom.textarea.value = parsed.identifiers.map(formatIdentifierForTextarea).join("\n");
    syncCounter();

    const noun = parsed.totalCount === 1 ? "identifier" : "identifiers";
    const sourceDetail =
      parsed.sourceFormat === "filesure_csv"
        ? ` from the "identifier" column of "${file.name}"`
        : ` from "${file.name}"`;

    if (parsed.exceedsLimit) {
      setImportStatus(
        dom,
        `Loaded ${parsed.totalCount} ${noun} from ${file.name} (exceeds ${CONFIG.MAX_IDENTIFIERS}-limit)`,
        true
      );
      showAlert(
        dom,
        "warning",
        `Imported ${parsed.totalCount} ${noun}${sourceDetail}`,
        `This exceeds the ${CONFIG.MAX_IDENTIFIERS}-identifier API limit. Remove ${parsed.totalCount - CONFIG.MAX_IDENTIFIERS} entries before validating.`
      );
    } else {
      setImportStatus(dom, `Loaded ${parsed.totalCount} ${noun} from ${file.name}`, false);
      showAlert(
        dom,
        "info",
        "File imported",
        `Loaded ${parsed.totalCount} ${noun}${sourceDetail}. Click Validate Identifiers to submit.`
      );
    }
  } catch {
    setImportStatus(dom, "");
    showAlert(
      dom,
      "error",
      "File read failed",
      `Could not read "${file.name}". Ensure it is a plain text (.txt) or CSV (.csv) file.`
    );
  }
}

/**
 * Handle selection via the native file input.
 * @param {Event} event
 */
async function handleFileImport(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  input.value = "";
  if (file) {
    await processImportedFile(file);
  }
}

/**
 * Wire drag-and-drop listeners on the upload area.
 */
function setupDropzone() {
  if (!dom.uploadDropzone) return;

  let dragDepth = 0;

  const hasFiles = (event) =>
    Boolean(event.dataTransfer && Array.from(event.dataTransfer.types || []).includes("Files"));

  dom.uploadDropzone.addEventListener("dragenter", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (state.isLoading) return;
    dragDepth += 1;
    dom.uploadDropzone.classList.add("is-dragover");
  });

  dom.uploadDropzone.addEventListener("dragover", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (state.isLoading) return;
    event.dataTransfer.dropEffect = "copy";
    dom.uploadDropzone.classList.add("is-dragover");
  });

  dom.uploadDropzone.addEventListener("dragleave", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      dom.uploadDropzone.classList.remove("is-dragover");
    }
  });

  dom.uploadDropzone.addEventListener("drop", async (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth = 0;
    dom.uploadDropzone.classList.remove("is-dragover");
    if (state.isLoading) return;

    const files = event.dataTransfer.files;
    if (!files || files.length === 0) return;

    await processImportedFile(files[0]);
  });
}

/**
 * Wire all event listeners.
 */
function init() {
  dom.form.addEventListener("submit", handleSubmit);
  dom.textarea.addEventListener("input", syncCounter);

  // Submit shortcut: Ctrl+Enter / Cmd+Enter
  dom.textarea.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      dom.form.requestSubmit();
    }
  });

  dom.clearBtn.addEventListener("click", handleClear);
  dom.fileImportInput.addEventListener("change", handleFileImport);
  setupDropzone();
  dom.alertDismiss.addEventListener("click", () => hideAlert(dom));

  for (const pill of dom.filterPills) {
    pill.addEventListener("click", () => {
      state.activeFilter = pill.dataset.filter || "all";
      updateFilterPills(dom, state.activeFilter);
      refreshTable();
    });
  }

  dom.searchInput.addEventListener("input", (event) => {
    state.searchQuery = event.target.value;
    refreshTable();
  });

  dom.resetFiltersBtn.addEventListener("click", () => {
    state.activeFilter = "all";
    state.searchQuery = "";
    dom.searchInput.value = "";
    updateFilterPills(dom, "all");
    refreshTable();
  });

  dom.exportCsvBtn.addEventListener("click", () => {
    if (!state.apiPayload) return;
    const displayed = getFilteredResults();
    if (displayed.length === 0) return;
    exportResultsAsCsv(displayed);
  });

  dom.exportJsonBtn.addEventListener("click", () => {
    if (!state.apiPayload) return;
    const displayed = getFilteredResults();
    if (displayed.length === 0) return;
    exportPayloadAsJson(buildDisplayedExportPayload(displayed));
  });

  dom.dialogCloseBtn.addEventListener("click", closeDetailDialog);
  dom.dialogDoneBtn.addEventListener("click", closeDetailDialog);
  dom.dialog.addEventListener("close", handleDialogClosed);

  // Fallback light-dismiss for browsers without native <dialog closedby="any"> support (e.g., Safari).
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dom.dialog.addEventListener("click", (event) => {
      if (event.target !== dom.dialog) return;
      const rect = dom.dialog.getBoundingClientRect();
      const clickedInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!clickedInside) {
        closeDetailDialog();
      }
    });
  }

  dom.dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDetailDialog();
  });

  dom.dialogCopyBtn.addEventListener("click", async () => {
    if (!state.selectedItem) return;
    const value = state.selectedItem.normalized_identifier || state.selectedItem.identifier || "";
    try {
      await navigator.clipboard.writeText(value);
      dom.dialogCopyBtn.textContent = "Copied!";
      window.setTimeout(() => {
        dom.dialogCopyBtn.textContent = "Copy Identifier";
      }, 1500);
    } catch {
      dom.dialogCopyBtn.textContent = "Copy failed";
    }
  });

  syncCounter();
}

init();
