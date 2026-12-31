import { CONFIG } from "./config.js";

/**
 * Helper to create a DOM element safely without innerHTML.
 * @param {string} tag
 * @param {{ className?: string, text?: string, attrs?: Record<string, string>, dataset?: Record<string, string> }} [options]
 * @returns {HTMLElement}
 */
function el(tag, options = {}) {
  const node = document.createElement(tag);
  if (options.className) {
    node.className = options.className;
  }
  if (options.text !== undefined) {
    node.textContent = options.text;
  }
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      node.setAttribute(key, value);
    }
  }
  if (options.dataset) {
    for (const [key, value] of Object.entries(options.dataset)) {
      node.dataset[key] = value;
    }
  }
  return node;
}

/**
 * Cache DOM references once on initialization.
 */
export function getElements() {
  return {
    apiStatus: document.getElementById("api-status"),
    apiStatusLabel: document.getElementById("api-status-label"),
    alertBanner: document.getElementById("alert-banner"),
    alertContent: document.getElementById("alert-content"),
    alertDismiss: document.getElementById("alert-dismiss"),
    form: document.getElementById("validate-form"),
    textarea: document.getElementById("identifiers-input"),
    duplicateNotice: document.getElementById("duplicate-notice"),
    uploadDropzone: document.getElementById("upload-dropzone"),
    importStatus: document.getElementById("import-status"),
    fileImportInput: document.getElementById("file-import-input"),
    clearBtn: document.getElementById("clear-btn"),
    submitBtn: document.getElementById("submit-btn"),
    submitLabel: document.getElementById("submit-label"),
    submitSpinner: document.querySelector("#submit-btn .btn-spinner"),
    welcomeState: document.getElementById("welcome-state"),
    summarySection: document.getElementById("summary-section"),
    responseMeta: document.getElementById("response-meta"),
    kpiTotal: document.getElementById("kpi-total"),
    kpiValid: document.getElementById("kpi-valid"),
    kpiInvalid: document.getElementById("kpi-invalid"),
    kpiCompanies: document.getElementById("kpi-companies"),
    kpiLlps: document.getElementById("kpi-llps"),
    validityRatio: document.getElementById("validity-ratio"),
    ratioValidFill: document.getElementById("ratio-valid-fill"),
    ratioInvalidFill: document.getElementById("ratio-invalid-fill"),
    ratioValidLabel: document.getElementById("ratio-valid-label"),
    ratioInvalidLabel: document.getElementById("ratio-invalid-label"),
    resultsSection: document.getElementById("results-section"),
    resultsCountLabel: document.getElementById("results-count-label"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    exportJsonBtn: document.getElementById("export-json-btn"),
    filterPills: Array.from(document.querySelectorAll(".filter-pill")),
    searchInput: document.getElementById("search-input"),
    resultsTbody: document.getElementById("results-tbody"),
    emptyFilterState: document.getElementById("empty-filter-state"),
    resetFiltersBtn: document.getElementById("reset-filters-btn"),
    dialog: document.getElementById("detail-dialog"),
    dialogBadges: document.getElementById("dialog-badges"),
    dialogTitle: document.getElementById("detail-dialog-title"),
    dialogNormalized: document.getElementById("dialog-normalized"),
    dialogBody: document.getElementById("dialog-body"),
    dialogCloseBtn: document.getElementById("dialog-close-btn"),
    dialogCopyBtn: document.getElementById("dialog-copy-btn"),
    dialogDoneBtn: document.getElementById("dialog-done-btn"),
  };
}

/**
 * Update the truthful backend connection status indicator.
 * @param {ReturnType<typeof getElements>} dom
 * @param {"idle" | "checking" | "connected" | "unreachable"} state
 * @param {string} label
 */
export function setApiStatus(dom, state, label) {
  dom.apiStatus.dataset.state = state;
  dom.apiStatusLabel.textContent = label;
}

/**
 * Show an accessible alert banner.
 * @param {ReturnType<typeof getElements>} dom
 * @param {"error" | "warning" | "info"} variant
 * @param {string} title
 * @param {string} [message]
 * @param {string[]} [items]
 */
export function showAlert(dom, variant, title, message = "", items = []) {
  dom.alertBanner.dataset.variant = variant;
  dom.alertContent.replaceChildren();

  dom.alertContent.appendChild(el("strong", { text: title }));

  if (message) {
    dom.alertContent.appendChild(el("span", { text: message }));
  }

  if (Array.isArray(items) && items.length > 0) {
    const list = el("ul");
    for (const item of items) {
      list.appendChild(el("li", { text: item }));
    }
    dom.alertContent.appendChild(list);
  }

  dom.alertBanner.hidden = false;
}

/**
 * Hide the alert banner.
 * @param {ReturnType<typeof getElements>} dom
 */
export function hideAlert(dom) {
  dom.alertBanner.hidden = true;
  dom.alertContent.replaceChildren();
}

/**
 * Update over-limit visual state and duplicate notice.
 * (The 100-identifier maximum remains strictly enforced on submit and import.)
 * @param {ReturnType<typeof getElements>} dom
 * @param {{ totalCount: number, duplicateCount: number, exceedsLimit: boolean }} parsed
 */
export function updateInputCounter(dom, parsed) {
  dom.textarea.classList.toggle("is-over-limit", parsed.exceedsLimit);

  if (parsed.duplicateCount > 0) {
    const noun = parsed.duplicateCount === 1 ? "duplicate" : "duplicates";
    dom.duplicateNotice.textContent = `${parsed.duplicateCount} exact ${noun} detected (case-insensitive); all entries will be submitted as entered.`;
    dom.duplicateNotice.hidden = false;
  } else {
    dom.duplicateNotice.hidden = true;
    dom.duplicateNotice.textContent = "";
  }
}

/**
 * Toggle loading state on the submit button and form controls.
 * @param {ReturnType<typeof getElements>} dom
 * @param {boolean} isLoading
 */
export function setLoadingState(dom, isLoading) {
  dom.submitBtn.disabled = isLoading;
  dom.clearBtn.disabled = isLoading;
  dom.fileImportInput.disabled = isLoading;
  if (dom.uploadDropzone) {
    dom.uploadDropzone.dataset.disabled = String(isLoading);
  }
  dom.submitSpinner.hidden = !isLoading;
  dom.submitLabel.textContent = isLoading ? "Validating…" : "Validate Identifiers";
  dom.form.setAttribute("aria-busy", String(isLoading));
}

/**
 * Show or clear the inline imported file badge inside the dropzone.
 * @param {ReturnType<typeof getElements>} dom
 * @param {string} [text]
 * @param {boolean} [isWarning]
 */
export function setImportStatus(dom, text = "", isWarning = false) {
  if (!dom.importStatus) return;
  if (!text) {
    dom.importStatus.textContent = "";
    dom.importStatus.classList.remove("is-warning");
    dom.importStatus.hidden = true;
    return;
  }
  dom.importStatus.textContent = text;
  dom.importStatus.classList.toggle("is-warning", isWarning);
  dom.importStatus.hidden = false;
}

/**
 * Determine whether a state string represents a legacy code.
 * @param {string | null | undefined} stateName
 * @returns {boolean}
 */
function isLegacyState(stateName) {
  return typeof stateName === "string" && stateName.toLowerCase().includes("(legacy)");
}

/**
 * Build a type badge element for CIN, LLPIN, or UNKNOWN.
 * @param {string} type
 * @returns {HTMLElement}
 */
function createTypeBadge(type) {
  const normalized = typeof type === "string" ? type.toUpperCase() : "UNKNOWN";
  if (normalized === "CIN") {
    return el("span", { className: "badge badge-cin", text: "CIN" });
  }
  if (normalized === "LLPIN") {
    return el("span", { className: "badge badge-llpin", text: "LLPIN" });
  }
  return el("span", { className: "badge badge-unknown", text: normalized || "UNKNOWN" });
}

/**
 * Build a status badge element for valid/invalid.
 * @param {boolean} isValid
 * @returns {HTMLElement}
 */
function createStatusBadge(isValid) {
  return el("span", {
    className: isValid ? "badge badge-valid" : "badge badge-invalid",
    text: isValid ? "Valid" : "Invalid",
  });
}

/**
 * Render the KPI summary section directly from API data.summary.
 * @param {ReturnType<typeof getElements>} dom
 * @param {object} summary
 * @param {string} message
 * @param {string} timestampLabel
 */
export function renderSummary(dom, summary, message, timestampLabel) {
  const total = Number(summary.total ?? 0);
  const valid = Number(summary.valid ?? 0);
  const invalid = Number(summary.invalid ?? 0);

  dom.kpiTotal.textContent = String(total);
  dom.kpiValid.textContent = String(valid);
  dom.kpiInvalid.textContent = String(invalid);
  dom.kpiCompanies.textContent = String(summary.companies ?? 0);
  dom.kpiLlps.textContent = String(summary.llps ?? 0);
  dom.responseMeta.textContent = `${message} (${timestampLabel})`;

  if (dom.validityRatio && total > 0) {
    const validPct = Math.round((valid / total) * 1000) / 10;
    const invalidPct = Math.round((invalid / total) * 1000) / 10;
    dom.ratioValidFill.style.width = `${(valid / total) * 100}%`;
    dom.ratioInvalidFill.style.width = `${(invalid / total) * 100}%`;
    dom.ratioValidLabel.textContent = `${validPct}% valid (${valid})`;
    dom.ratioInvalidLabel.textContent = `${invalidPct}% invalid (${invalid})`;
    dom.validityRatio.hidden = false;
  } else if (dom.validityRatio) {
    dom.validityRatio.hidden = true;
  }

  dom.welcomeState.hidden = true;
  dom.summarySection.hidden = false;
  dom.resultsSection.hidden = false;
}

/**
 * Clear rendered results and restore initial welcome state.
 * @param {ReturnType<typeof getElements>} dom
 */
export function clearResultsView(dom) {
  dom.resultsTbody.replaceChildren();
  dom.summarySection.hidden = true;
  dom.resultsSection.hidden = true;
  dom.emptyFilterState.hidden = true;
  if (dom.validityRatio) {
    dom.validityRatio.hidden = true;
  }
  dom.welcomeState.hidden = false;
  dom.searchInput.value = "";
}

/**
 * Build a labeled metadata chip (e.g. LISTING: Listed).
 * @param {string} label
 * @param {string} value
 * @param {{ legacy?: boolean, mono?: boolean }} [opts]
 * @returns {HTMLElement}
 */
function createMetaChip(label, value, opts = {}) {
  const chip = el("span", { className: "meta-chip" });
  chip.appendChild(el("span", { className: "meta-chip-label", text: label }));
  chip.appendChild(
    el("span", {
      className: opts.mono ? "meta-chip-value mono" : "meta-chip-value",
      text: value,
    })
  );
  if (opts.legacy) {
    chip.appendChild(el("span", { className: "badge badge-legacy", text: "Legacy" }));
  }
  return chip;
}

/**
 * Build the decoded summary or validation error content cell for a table row.
 * Displays ONLY fields returned by the Django API.
 * @param {object} item
 * @returns {HTMLElement}
 */
function buildSummaryCellContent(item) {
  const wrapper = el("div", { className: "summary-cell" });

  if (!item.is_valid) {
    const errors = Array.isArray(item.errors) && item.errors.length > 0
      ? item.errors
      : ["Validation failed."];
    const list = el("ul", { className: "error-list" });
    for (const errText of errors) {
      list.appendChild(el("li", { text: String(errText) }));
    }
    wrapper.appendChild(list);
    return wrapper;
  }

  const details = item.details || {};

  if (item.identifier_type === "CIN") {
    const chips = el("div", { className: "summary-chips" });

    if (details.listing_status) {
      chips.appendChild(createMetaChip("Listing", details.listing_status));
    }

    if (details.state) {
      chips.appendChild(
        createMetaChip("State", details.state, { legacy: isLegacyState(details.state) })
      );
    }

    if (details.incorporation_year !== null && details.incorporation_year !== undefined) {
      chips.appendChild(
        createMetaChip("Year", String(details.incorporation_year), { mono: true })
      );
    }

    wrapper.appendChild(chips);

    if (details.company_type) {
      wrapper.appendChild(
        el("div", {
          className: "summary-subnote",
          text: details.company_type_code
            ? `${details.company_type} (${details.company_type_code})`
            : details.company_type,
        })
      );
    }
    return wrapper;
  }

  if (item.identifier_type === "LLPIN") {
    const chips = el("div", { className: "summary-chips" });
    if (details.letter_series) {
      chips.appendChild(createMetaChip("Series", details.letter_series, { mono: true }));
    }
    if (details.serial_number) {
      chips.appendChild(createMetaChip("Serial", details.serial_number, { mono: true }));
    }
    wrapper.appendChild(chips);

    if (details.information_note) {
      wrapper.appendChild(el("div", { className: "summary-subnote is-llpin-note", text: details.information_note }));
    }
    return wrapper;
  }

  wrapper.appendChild(el("span", { className: "summary-subnote", text: "No decoded details returned." }));
  return wrapper;
}

/**
 * Render filtered validation rows into the results table.
 * @param {ReturnType<typeof getElements>} dom
 * @param {object[]} rows
 * @param {number} totalCount
 * @param {(item: object, trigger: HTMLElement) => void} onSelectDetail
 */
export function renderResultsTable(dom, rows, totalCount, onSelectDetail) {
  dom.resultsCountLabel.textContent =
    rows.length === totalCount
      ? `Showing all ${totalCount} ${totalCount === 1 ? "result" : "results"}`
      : `Showing ${rows.length} of ${totalCount} results`;

  dom.resultsTbody.replaceChildren();

  if (rows.length === 0) {
    dom.emptyFilterState.hidden = false;
    return;
  }

  dom.emptyFilterState.hidden = true;

  const fragment = document.createDocumentFragment();

  for (const item of rows) {
    const tr = el("tr", { className: item.is_valid ? "row-valid" : "row-invalid" });

    // Identifier cell
    const tdId = el("td", { attrs: { "data-label": "Identifier" } });
    const idBox = el("div", { className: "identifier-cell" });
    idBox.appendChild(el("span", { className: "identifier-primary", text: String(item.identifier ?? "") }));

    if (
      item.normalized_identifier &&
      item.normalized_identifier !== item.identifier
    ) {
      idBox.appendChild(
        el("span", {
          className: "identifier-normalized",
          text: `Normalized: ${item.normalized_identifier}`,
        })
      );
    }
    tdId.appendChild(idBox);

    // Type cell
    const tdType = el("td", { className: "col-badge", attrs: { "data-label": "Type" } });
    tdType.appendChild(createTypeBadge(item.identifier_type));

    // Status cell
    const tdStatus = el("td", { className: "col-badge", attrs: { "data-label": "Status" } });
    tdStatus.appendChild(createStatusBadge(Boolean(item.is_valid)));

    // Summary / Errors cell
    const tdSummary = el("td", {
      attrs: { "data-label": item.is_valid ? "Decoded Summary" : "Validation Errors" },
    });
    tdSummary.appendChild(buildSummaryCellContent(item));

    // Action cell
    const tdAction = el("td", { className: "col-action" });
    const detailsBtn = el("button", {
      className: "btn btn-details btn-sm",
      attrs: {
        type: "button",
        "aria-label": `View details for ${item.normalized_identifier || item.identifier}`,
      },
    });
    detailsBtn.appendChild(document.createTextNode("Details"));
    detailsBtn.appendChild(el("span", { className: "btn-chevron", text: "›", attrs: { "aria-hidden": "true" } }));
    detailsBtn.addEventListener("click", () => onSelectDetail(item, detailsBtn));
    tdAction.appendChild(detailsBtn);

    tr.append(tdId, tdType, tdStatus, tdSummary, tdAction);
    fragment.appendChild(tr);
  }

  dom.resultsTbody.appendChild(fragment);
}

/**
 * Append a definition-list row for the detail modal.
 * @param {HTMLElement} list
 * @param {string} label
 * @param {string | number | null | undefined} value
 * @param {{ fullWidth?: boolean, mono?: boolean, legacyBadge?: boolean }} [opts]
 */
function addDetailField(list, label, value, opts = {}) {
  const item = el("div", { className: opts.fullWidth ? "detail-item is-full" : "detail-item" });
  item.appendChild(el("dt", { text: label }));

  const isNull = value === null || value === undefined || value === "";
  const dd = el("dd", { className: isNull ? "is-null" : opts.mono ? "mono" : "" });
  dd.textContent = isNull ? "Not encoded (requires MCA lookup)" : String(value);

  if (!isNull && opts.legacyBadge) {
    dd.appendChild(el("span", { className: "badge badge-legacy", text: "Legacy code" }));
  }

  item.appendChild(dd);
  list.appendChild(item);
}

/**
 * Open the native modal dialog populated safely with one API result item.
 * @param {ReturnType<typeof getElements>} dom
 * @param {object} item
 */
export function openDetailDialog(dom, item) {
  dom.dialog.dataset.status = item.is_valid ? "valid" : "invalid";
  dom.dialogBadges.replaceChildren(
    createTypeBadge(item.identifier_type),
    createStatusBadge(Boolean(item.is_valid))
  );

  dom.dialogTitle.textContent = String(item.identifier ?? "");
  dom.dialogCopyBtn.textContent = "Copy Identifier";

  if (item.normalized_identifier && item.normalized_identifier !== item.identifier) {
    dom.dialogNormalized.textContent = `Normalized value: ${item.normalized_identifier}`;
    dom.dialogNormalized.hidden = false;
  } else {
    dom.dialogNormalized.textContent = "";
    dom.dialogNormalized.hidden = true;
  }

  dom.dialogBody.replaceChildren();

  if (!item.is_valid) {
    const callout = el("div", { className: "dialog-callout is-error" });
    const errors = Array.isArray(item.errors) && item.errors.length > 0
      ? item.errors
      : ["Validation failed."];
    callout.appendChild(
      el("strong", {
        text: errors.length === 1 ? "Validation Error" : `${errors.length} Validation Errors`,
      })
    );
    const list = el("ul");
    for (const errText of errors) {
      list.appendChild(el("li", { text: String(errText) }));
    }
    callout.appendChild(list);
    dom.dialogBody.appendChild(callout);
  }

  const dl = el("dl", { className: "detail-grid" });

  if (item.is_valid && item.details) {
    const d = item.details;

    if (item.identifier_type === "CIN") {
      addDetailField(dl, "Entity Type", d.entity_type);
      addDetailField(dl, "Listing Status", d.listing_status);
      addDetailField(dl, "Industry Code", d.industry_code, { mono: true });
      addDetailField(dl, "Incorporation Year", d.incorporation_year, { mono: true });
      addDetailField(dl, "State / UT Code", d.state_code, { mono: true });
      addDetailField(dl, "State / UT", d.state, { legacyBadge: isLegacyState(d.state) });
      addDetailField(dl, "Company Type Code", d.company_type_code, { mono: true });
      addDetailField(dl, "Registration Number", d.registration_number, { mono: true });
      addDetailField(dl, "Company Type", d.company_type, { fullWidth: true });
      dom.dialogBody.appendChild(dl);
    } else if (item.identifier_type === "LLPIN") {
      addDetailField(dl, "Entity Type", d.entity_type);
      addDetailField(dl, "Letter Series", d.letter_series, { mono: true });
      addDetailField(dl, "Serial Number", d.serial_number, { mono: true });
      addDetailField(dl, "Listing Status", d.listing_status);
      addDetailField(dl, "State / UT", d.state);
      addDetailField(dl, "Incorporation Year", d.incorporation_year);
      addDetailField(dl, "Company Type", d.company_type);
      dom.dialogBody.appendChild(dl);

      if (d.information_note) {
        const noteBox = el("div", { className: "dialog-callout is-info" });
        noteBox.appendChild(el("strong", { text: "Information Note" }));
        noteBox.appendChild(el("p", { text: d.information_note }));
        dom.dialogBody.appendChild(noteBox);
      }
    }
  } else {
    addDetailField(dl, "Input Identifier", item.identifier, { mono: true });
    addDetailField(dl, "Normalized Identifier", item.normalized_identifier || "—", { mono: true });
    addDetailField(dl, "Detected Type", item.identifier_type || "UNKNOWN");
    addDetailField(dl, "Decoded Details", "None (identifier is invalid)");
    dom.dialogBody.appendChild(dl);
  }

  if (typeof dom.dialog.showModal === "function") {
    dom.dialog.showModal();
  } else {
    dom.dialog.setAttribute("open", "");
  }
}

/**
 * Sync filter pill active states and aria-pressed attributes.
 * @param {ReturnType<typeof getElements>} dom
 * @param {string} activeFilter
 */
export function updateFilterPills(dom, activeFilter) {
  for (const pill of dom.filterPills) {
    const isActive = pill.dataset.filter === activeFilter;
    pill.classList.toggle("is-active", isActive);
    pill.setAttribute("aria-pressed", String(isActive));
  }
}

/**
 * Escape a single CSV cell per RFC 4180 and protect spreadsheet users from formula injection.
 * @param {unknown} rawValue
 * @returns {string}
 */
function toSafeCsvCell(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return "";
  }
  let str = String(rawValue);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Trigger a browser download of a text blob safely.
 * @param {string} filename
 * @param {string} content
 * @param {string} mimeType
 */
function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Build a filename-safe timestamp suffix.
 * @returns {string}
 */
function makeTimestampSlug() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/**
 * Export the actual API results array as a UTF-8 CSV file.
 * @param {object[]} results
 */
export function exportResultsAsCsv(results) {
  const headers = [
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
  ];

  const lines = [headers.join(",")];

  for (const item of results) {
    const d = item.details || {};
    const errors = Array.isArray(item.errors) ? item.errors.join(" | ") : "";
    const row = [
      item.identifier,
      item.normalized_identifier,
      item.identifier_type,
      item.is_valid,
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
      d.information_note,
      errors,
    ];
    lines.push(row.map(toSafeCsvCell).join(","));
  }

  // Prefix UTF-8 BOM for clean spreadsheet encoding.
  const csv = "\uFEFF" + lines.join("\r\n");
  triggerDownload(
    `filesure-validation-${makeTimestampSlug()}.csv`,
    csv,
    "text/csv;charset=utf-8"
  );
}

/**
 * Export the exact API JSON response payload.
 * @param {object} apiPayload
 */
export function exportPayloadAsJson(apiPayload) {
  const json = JSON.stringify(apiPayload, null, 2);
  triggerDownload(
    `filesure-validation-${makeTimestampSlug()}.json`,
    json,
    "application/json;charset=utf-8"
  );
}
