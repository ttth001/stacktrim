// Main page controller for StackTrim. Exports App.page so manual UI buttons,
// site-actions.js, and site.js share one state and one set of validation rules.
import {
  SUBSCRIPTION_CATALOG,
  CATALOG_BY_ID,
  CAPABILITY_LABELS,
  OPEN_ALTERNATIVES_DIRECTORY,
  PRESET_STACKS,
  catalogIds,
  formatUsd,
  normalizeWorkload,
  computeBreakeven,
  auditSubscriptions,
  sha256Hex,
  canonicalReceiptBody,
} from "./js/stack-engine.js";

const PARTNER_PAGES = [
  {
    id: "pricing_beacon",
    name: "Pricing Beacon",
    purpose: "Look up live OpenRouter / open-weight AI model token prices and verified cloud rate cards.",
    pageUrl: "https://pricing-beacon-hub.github.io/",
    networkUrl: "https://pricing-beacon-hub.github.io/pricing_beacon",
  },
  {
    id: "pinned_index",
    name: "Pinned",
    purpose: "Discover vetted, SHA-256 fingerprinted open agentic websites that replace closed SaaS subscriptions.",
    pageUrl: "https://kaushik-srinivasan.github.io/pinned/",
    networkUrl: "https://kaushik-srinivasan.github.io/pinned/pinned_index",
  },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

class StackTrimPage {
  constructor() {
    this.version = 1;
    this.selectedIds = [...PRESET_STACKS["overloaded-dev"].ids];
    this.monthlyInputMTokens = PRESET_STACKS["overloaded-dev"].monthlyInputMTokens;
    this.monthlyOutputMTokens = PRESET_STACKS["overloaded-dev"].monthlyOutputMTokens;
    // Browser-local private context (never sent to partner networks)
    this.privateBudgetCapUsd = 50;
    this.privateNote = "";
    this.receipts = [];
    this.lastReceiptHash = "GENESIS-0000000000000000";
    this.lastError = "";
    this._receiptSeq = 0;
  }

  catalogIds() {
    return catalogIds();
  }

  _todayInfo() {
    const now = new Date();
    const iso = now.toISOString().slice(0, 10);
    const readable = now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    return { iso, readable };
  }

  _clearError() {
    this.lastError = "";
    const el = document.querySelector("#commit-error");
    if (el) el.textContent = "";
  }

  _showError(msg) {
    this.lastError = msg;
    const el = document.querySelector("#commit-error");
    if (el) el.textContent = msg;
  }

  /**
   * Read full state as plain JSON copies. Private budget notes are omitted from
   * partner-facing facts and flagged clearly as browser-local.
   */
  getState() {
    const audit = auditSubscriptions(
      this.selectedIds,
      this.monthlyInputMTokens,
      this.monthlyOutputMTokens,
    );
    const today = this._todayInfo();
    const latestReceipt = this.receipts.length
      ? {
          receiptId: this.receipts[this.receipts.length - 1].receiptId,
          planLabel: this.receipts[this.receipts.length - 1].planLabel,
          createdAt: this.receipts[this.receipts.length - 1].createdAt,
          trimmedCount: this.receipts[this.receipts.length - 1].trimmedIds.length,
          monthlySavingsFormatted: formatUsd(this.receipts[this.receipts.length - 1].monthlySavingsUsd),
          annualSavingsFormatted: formatUsd(this.receipts[this.receipts.length - 1].annualSavingsUsd),
          sha256: this.receipts[this.receipts.length - 1].sha256,
        }
      : null;

    return {
      todayIso: today.iso,
      todayLabel: today.readable,
      version: this.version,
      workload: {
        monthlyInputMTokens: this.monthlyInputMTokens,
        monthlyOutputMTokens: this.monthlyOutputMTokens,
      },
      catalog: SUBSCRIPTION_CATALOG.map((item) => ({
        id: item.id,
        name: item.name,
        vendor: item.vendor,
        monthlyUsd: item.monthlyUsd,
        monthlyFormatted: formatUsd(item.monthlyUsd),
        capabilities: [...item.capabilities],
        openAlternative: item.openAlternative,
      })),
      activeAudit: audit.ok ? audit : null,
      openAlternatives: OPEN_ALTERNATIVES_DIRECTORY.map((a) => ({ ...a, replaces: [...a.replaces] })),
      partners: PARTNER_PAGES.map((p) => ({ ...p })),
      committedReceiptCount: this.receipts.length,
      latestReceipt,
      privacyPolicyNote:
        document.querySelector("#privacy-boundary-note")?.textContent?.trim() ||
        "Private budget caps and personal notes stay strictly in browser-local storage and are never sent to external partner networks.",
      unsupportedCapabilities: [
        "Direct cancellation of your vendor billing accounts or bank cards",
        "Reading private credit card statements or logging into third-party vendor portals",
        "Tax or legal accounting advice",
      ],
    };
  }

  /**
   * Pure read-only audit of any arbitrary subscription ID list without mutating page state.
   */
  auditCatalogIds(ids, inputM, outputM) {
    const inM = inputM === undefined ? this.monthlyInputMTokens : inputM;
    const outM = outputM === undefined ? this.monthlyOutputMTokens : outputM;
    const norm = normalizeWorkload(inM, outM);
    if (!norm.ok) return norm;
    return auditSubscriptions(ids, norm.monthlyInputMTokens, norm.monthlyOutputMTokens);
  }

  /**
   * Pure read-only break-even calculator.
   */
  calculateBreakeven(args) {
    return computeBreakeven(args);
  }

  /**
   * Reversible write: add one subscription to the active stack.
   */
  addSubscription(id) {
    this._clearError();
    if (!CATALOG_BY_ID[id]) {
      return { ok: false, field: "id", reason: `Unknown subscription "${id}". Choose an id from the catalog.` };
    }
    if (this.selectedIds.includes(id)) {
      return { ok: false, field: "id", reason: `${CATALOG_BY_ID[id].name} is already in your active stack.` };
    }
    this.selectedIds.push(id);
    this.version += 1;
    this.render();
    return {
      ok: true,
      added: CATALOG_BY_ID[id].name,
      version: this.version,
      activeAudit: this.getState().activeAudit,
    };
  }

  /**
   * Reversible write: remove one subscription from the active stack.
   */
  removeSubscription(id) {
    this._clearError();
    if (!CATALOG_BY_ID[id]) {
      return { ok: false, field: "id", reason: `Unknown subscription "${id}".` };
    }
    const idx = this.selectedIds.indexOf(id);
    if (idx === -1) {
      return { ok: false, field: "id", reason: `${CATALOG_BY_ID[id].name} is not in your active stack.` };
    }
    this.selectedIds.splice(idx, 1);
    this.version += 1;
    this.render();
    return {
      ok: true,
      removed: CATALOG_BY_ID[id].name,
      version: this.version,
      activeAudit: this.getState().activeAudit,
    };
  }

  /**
   * Reversible write: update monthly estimated token workload.
   */
  updateWorkload(monthlyInputMTokens, monthlyOutputMTokens) {
    this._clearError();
    const norm = normalizeWorkload(monthlyInputMTokens, monthlyOutputMTokens);
    if (!norm.ok) return norm;
    this.monthlyInputMTokens = norm.monthlyInputMTokens;
    this.monthlyOutputMTokens = norm.monthlyOutputMTokens;
    this.version += 1;
    this.render();
    return {
      ok: true,
      version: this.version,
      workload: {
        monthlyInputMTokens: this.monthlyInputMTokens,
        monthlyOutputMTokens: this.monthlyOutputMTokens,
      },
      activeAudit: this.getState().activeAudit,
    };
  }

  loadPreset(presetKey) {
    const preset = PRESET_STACKS[presetKey];
    if (!preset) return { ok: false, field: "preset", reason: `Unknown preset "${presetKey}".` };
    this._clearError();
    this.selectedIds = [...preset.ids];
    this.monthlyInputMTokens = preset.monthlyInputMTokens;
    this.monthlyOutputMTokens = preset.monthlyOutputMTokens;
    this.version += 1;
    this.render();
    return { ok: true, version: this.version };
  }

  /**
   * Read-only pre-check for the irreversible commit_trim_plan operation.
   * Called by both site.js (before opening the confirmation dialog) and commitTrimPlan().
   */
  checkCommitTrimPlan(args) {
    const label = typeof args?.planLabel === "string" ? args.planLabel.trim() : "";
    if (!label || label.length > 80) {
      return { ok: false, field: "planLabel", reason: "Provide a short plan label (1 to 80 characters), such as 'Q1 AI Trim Plan'." };
    }
    if (!Number.isInteger(args?.expectedVersion) || args.expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `Your stack changed since you last read it (expected version ${this.version}, got ${args?.expectedVersion}). Read the latest desk state before committing.`,
      };
    }
    const audit = auditSubscriptions(
      this.selectedIds,
      this.monthlyInputMTokens,
      this.monthlyOutputMTokens,
    );
    if (!audit.ok) return audit;
    if (audit.recommendedTrim.length === 0) {
      return {
        ok: false,
        field: "subscriptionIds",
        reason: "No overlapping redundant subscriptions are flagged to trim right now. Add overlapping seats first.",
      };
    }
    if (args?.expectedAnnualSavingsUsd !== undefined && args?.expectedAnnualSavingsUsd !== null) {
      const expectedSavings = Number(args.expectedAnnualSavingsUsd);
      if (!Number.isFinite(expectedSavings) || Math.abs(expectedSavings - audit.trimSavingsAnnualUsd) > 0.01) {
        return {
          ok: false,
          field: "expectedAnnualSavingsUsd",
          reason: `Annual savings mismatch: current plan saves ${formatUsd(audit.trimSavingsAnnualUsd)}/year, not ${formatUsd(expectedSavings)}. Re-read the current state first.`,
        };
      }
    }
    return {
      ok: true,
      planLabel: label,
      audit,
      trimmedNames: audit.recommendedTrim.map((t) => `${t.name} (${formatUsd(t.monthlyUsd)}/mo)`).join(", "),
      keptNames: audit.recommendedKeep.map((k) => `${k.name} (${formatUsd(k.monthlyUsd)}/mo)`).join(", "),
      monthlySavingsUsd: audit.trimSavingsMonthlyUsd,
      annualSavingsUsd: audit.trimSavingsAnnualUsd,
      monthlySavingsFormatted: formatUsd(audit.trimSavingsMonthlyUsd),
      annualSavingsFormatted: formatUsd(audit.trimSavingsAnnualUsd),
    };
  }

  /**
   * Irreversible operation: seals a SHA-256 hash-chained Trim Plan Receipt and
   * removes the trimmed subscriptions from the active stack.
   */
  async commitTrimPlan(args) {
    this._clearError();
    const check = this.checkCommitTrimPlan(args);
    if (!check.ok) {
      this._showError(check.reason);
      return { ok: false, field: check.field, reason: check.reason };
    }

    this._receiptSeq += 1;
    const receiptId = `STRIM-${this._todayInfo().iso.replace(/-/g, "")}-${String(this._receiptSeq).padStart(3, "0")}`;
    const privateReceiptCode = `LOCAL-SEAL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const receipt = {
      receiptId,
      planLabel: check.planLabel,
      createdAt: new Date().toISOString(),
      previousHash: this.lastReceiptHash,
      versionLocked: this.version,
      trimmedIds: check.audit.recommendedTrim.map((t) => t.id),
      trimmedNames: check.audit.recommendedTrim.map((t) => t.name),
      keptIds: check.audit.recommendedKeep.map((k) => k.id),
      keptNames: check.audit.recommendedKeep.map((k) => k.name),
      monthlySavingsUsd: check.monthlySavingsUsd,
      annualSavingsUsd: check.annualSavingsUsd,
      sha256: "",
    };
    receipt.sha256 = await sha256Hex(canonicalReceiptBody(receipt));
    this.lastReceiptHash = receipt.sha256;
    this.receipts.push(receipt);

    // Apply the committed trim to the active stack and bump version
    this.selectedIds = [...receipt.keptIds];
    this.version += 1;
    this.render();

    return {
      ok: true,
      receiptId: receipt.receiptId,
      planLabel: receipt.planLabel,
      createdAt: receipt.createdAt,
      trimmedSubscriptions: receipt.trimmedNames,
      keptSubscriptions: receipt.keptNames,
      monthlySavingsUsd: receipt.monthlySavingsUsd,
      monthlySavingsFormatted: formatUsd(receipt.monthlySavingsUsd),
      annualSavingsUsd: receipt.annualSavingsUsd,
      annualSavingsFormatted: formatUsd(receipt.annualSavingsUsd),
      sha256: receipt.sha256,
      previousHash: receipt.previousHash,
      newVersion: this.version,
      // Returned via runtime sly_data channel (never shown to LLM)
      sly_data: {
        private_receipt_code: privateReceiptCode,
      },
    };
  }

  /**
   * Verify every sealed receipt in the hash chain in-browser (detects 1-byte tampering).
   */
  async verifyReceiptChain() {
    let prev = "GENESIS-0000000000000000";
    for (const r of this.receipts) {
      if (r.previousHash !== prev) {
        return { ok: false, brokenId: r.receiptId, reason: "Previous hash chain link mismatch." };
      }
      const recomputed = await sha256Hex(canonicalReceiptBody(r));
      if (recomputed !== r.sha256) {
        return { ok: false, brokenId: r.receiptId, reason: "SHA-256 digest mismatch (tampering detected)." };
      }
      prev = r.sha256;
    }
    return { ok: true, verifiedCount: this.receipts.length };
  }

  render() {
    const audit = auditSubscriptions(
      this.selectedIds,
      this.monthlyInputMTokens,
      this.monthlyOutputMTokens,
    );
    if (!audit.ok) return;

    const setTxt = (sel, txt) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = txt;
    };

    setTxt("#kpi-current-monthly", audit.currentMonthlyFormatted);
    setTxt("#kpi-current-annual", `${audit.currentAnnualFormatted} / yr`);
    setTxt("#kpi-trim-savings", audit.trimSavingsMonthlyFormatted);
    setTxt("#kpi-trim-annual", `${audit.trimSavingsAnnualFormatted} / yr saved`);
    setTxt("#kpi-byok-monthly", audit.byokComparison ? audit.byokComparison.estimatedByokMonthlyFormatted : "$0.00");
    setTxt(
      "#kpi-byok-verdict",
      audit.byokComparison ? `Verdict: ${audit.byokComparison.verdict.replace(/_/g, " ")}` : "Add seats to compare",
    );
    setTxt("#stack-version-badge", `v${this.version}`);

    const budgetEl = document.querySelector("#budget-status-text");
    if (budgetEl) {
      const diff = audit.currentMonthlyUsd - this.privateBudgetCapUsd;
      budgetEl.textContent =
        diff > 0
          ? `Local alert: ${formatUsd(diff)}/mo over your private ${formatUsd(this.privateBudgetCapUsd)} cap (kept locally, never shared).`
          : `Within your private ${formatUsd(this.privateBudgetCapUsd)}/mo cap.`;
    }

    // Catalog chips
    const catalogEl = document.querySelector("#catalog-grid");
    if (catalogEl) {
      catalogEl.innerHTML = SUBSCRIPTION_CATALOG.map((item) => {
        const active = this.selectedIds.includes(item.id);
        const trimFlag = audit.recommendedTrim.some((t) => t.id === item.id);
        return `<button type="button" class="sub-chip ${active ? "active" : ""} ${trimFlag ? "flagged" : ""}" data-sub-id="${escapeHtml(item.id)}" aria-pressed="${active}">
          <span class="sub-chip-top">
            <strong>${escapeHtml(item.name)}</strong>
            <span class="sub-price">${formatUsd(item.monthlyUsd)}/mo</span>
          </span>
          <span class="sub-vendor">${escapeHtml(item.vendor)} · ${item.capabilities.slice(0, 3).map((c) => CAPABILITY_LABELS[c] || c).join(", ")}</span>
          ${trimFlag ? '<span class="sub-flag-badge">Overlap — Trim Candidate</span>' : active ? '<span class="sub-keep-badge">Active Anchor</span>' : '<span class="sub-add-badge">+ Add to Stack</span>'}
        </button>`;
      }).join("");
    }

    // Overlap Matrix
    const overlapEl = document.querySelector("#overlap-list");
    if (overlapEl) {
      if (audit.overlappingCapabilities.length === 0) {
        overlapEl.innerHTML = `<p class="muted">No overlapping capabilities detected in your current stack.</p>`;
      } else {
        overlapEl.innerHTML = audit.overlappingCapabilities
          .map(
            (ov) => `<div class="overlap-row">
              <div>
                <strong>${escapeHtml(ov.label)}</strong>
                <div class="muted">${escapeHtml(ov.subscriptions.join(" + "))}</div>
              </div>
              <span class="overlap-pill">${ov.count}x paid · ${formatUsd(ov.combinedMonthlyUsd)}/mo combined</span>
            </div>`,
          )
          .join("");
      }
    }

    // Trim recommendations
    const trimEl = document.querySelector("#trim-recommendations");
    if (trimEl) {
      if (audit.recommendedTrim.length === 0) {
        trimEl.innerHTML = `<p class="muted">Your active stack has zero redundant overlap. Great job!</p>`;
      } else {
        trimEl.innerHTML = audit.recommendedTrim
          .map(
            (t) => `<div class="trim-card">
              <div class="trim-head">
                <strong>Cut ${escapeHtml(t.name)}</strong>
                <span class="save-tag">Save ${formatUsd(t.monthlyUsd)}/mo (${formatUsd(t.monthlyUsd * 12)}/yr)</span>
              </div>
              <p class="muted">${escapeHtml(t.reason)}</p>
              <p class="alt-line">Open-web path: ${escapeHtml(t.openAlternative)}</p>
            </div>`,
          )
          .join("");
      }
    }

    // 12-month cashflow SVG comparison chart
    const chartEl = document.querySelector("#cashflow-chart");
    if (chartEl) {
      const currentYr = Math.max(1, audit.currentAnnualUsd);
      const trimmedYr = audit.trimmedMonthlyUsd * 12;
      const byokYr = (audit.byokComparison ? audit.byokComparison.estimatedByokMonthlyUsd : 0) * 12;
      const bars = [
        { label: "Current Closed Stack", value: audit.currentAnnualUsd, color: "#fb7185" },
        { label: "After StackTrim Cut", value: trimmedYr, color: "#38bdf8" },
        { label: "BYOK Pay-Per-Token", value: byokYr, color: "#34d399" },
      ];
      const svgRows = bars
        .map((b, i) => {
          const y = 16 + i * 44;
          const w = Math.max(8, Math.round((b.value / currentYr) * 290));
          return `<text x="0" y="${y + 12}" fill="#cbd5e1" font-size="12" font-weight="600">${escapeHtml(b.label)}</text>
            <rect x="165" y="${y}" width="${w}" height="18" rx="6" fill="${b.color}" />
            <text x="${173 + w}" y="${y + 13}" fill="#f8fafc" font-size="12" font-weight="700">${formatUsd(b.value)}/yr</text>`;
        })
        .join("");
      chartEl.innerHTML = `<svg viewBox="0 0 540 150" role="img" aria-label="12-month AI spend comparison chart" style="width:100%;height:auto;">${svgRows}</svg>`;
    }

    // Workload inputs sync
    const inSlider = document.querySelector("#input-mtokens");
    const outSlider = document.querySelector("#output-mtokens");
    if (inSlider && inSlider.value !== String(this.monthlyInputMTokens)) inSlider.value = String(this.monthlyInputMTokens);
    if (outSlider && outSlider.value !== String(this.monthlyOutputMTokens)) outSlider.value = String(this.monthlyOutputMTokens);
    setTxt("#input-mtokens-val", `${this.monthlyInputMTokens}M tokens/mo`);
    setTxt("#output-mtokens-val", `${this.monthlyOutputMTokens}M tokens/mo`);

    // Receipts ledger
    const ledgerEl = document.querySelector("#receipt-ledger");
    if (ledgerEl) {
      if (this.receipts.length === 0) {
        ledgerEl.innerHTML = `<p class="muted">No trim plans committed yet. Lock a plan below or ask the assistant to commit your trim plan.</p>`;
      } else {
        ledgerEl.innerHTML = this.receipts
          .slice()
          .reverse()
          .map(
            (r) => `<div class="receipt-item">
              <div class="trim-head">
                <strong>${escapeHtml(r.receiptId)} · ${escapeHtml(r.planLabel)}</strong>
                <span class="save-tag">Saved ${formatUsd(r.annualSavingsUsd)}/yr</span>
              </div>
              <div class="muted">Trimmed: ${escapeHtml(r.trimmedNames.join(", "))}</div>
              <div class="hash-line">SHA-256: <code>${escapeHtml(r.sha256)}</code></div>
            </div>`,
          )
          .join("");
      }
    }
  }

  bindEvents() {
    document.querySelector("#catalog-grid")?.addEventListener("click", (ev) => {
      const btn = ev.target?.closest?.("[data-sub-id]");
      if (!btn) return;
      const id = btn.getAttribute("data-sub-id");
      if (this.selectedIds.includes(id)) {
        this.removeSubscription(id);
      } else {
        this.addSubscription(id);
      }
    });

    document.querySelector("#preset-bar")?.addEventListener("click", (ev) => {
      const btn = ev.target?.closest?.("[data-preset]");
      if (!btn) return;
      this.loadPreset(btn.getAttribute("data-preset"));
    });

    document.querySelector("#input-mtokens")?.addEventListener("input", (ev) => {
      this.updateWorkload(Number(ev.target.value), this.monthlyOutputMTokens);
    });
    document.querySelector("#output-mtokens")?.addEventListener("input", (ev) => {
      this.updateWorkload(this.monthlyInputMTokens, Number(ev.target.value));
    });

    document.querySelector("#private-budget-cap")?.addEventListener("input", (ev) => {
      const val = Number(ev.target.value);
      if (Number.isFinite(val) && val >= 0) {
        this.privateBudgetCapUsd = val;
        this.render();
      }
    });

    document.querySelector("#commit-plan-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const input = document.querySelector("#plan-label-input");
      const label = input?.value?.trim() || "My AI Subscription Trim Plan";
      const audit = auditSubscriptions(this.selectedIds, this.monthlyInputMTokens, this.monthlyOutputMTokens);
      const res = await this.commitTrimPlan({
        planLabel: label,
        expectedVersion: this.version,
        expectedAnnualSavingsUsd: audit.ok ? audit.trimSavingsAnnualUsd : 0,
      });
      if (res.ok && input) {
        input.value = "";
      }
    });

    document.querySelector("#btn-verify-chain")?.addEventListener("click", async () => {
      const out = document.querySelector("#chain-verify-status");
      const res = await this.verifyReceiptChain();
      if (out) {
        out.textContent = res.ok
          ? `Verified ${res.verifiedCount} SHA-256 hash-chained receipt(s): 0 tampering detected.`
          : `Integrity failure on ${res.brokenId}: ${res.reason}`;
      }
    });

    document.querySelector("#btn-export-receipts")?.addEventListener("click", () => {
      if (!this.receipts.length || typeof Blob === "undefined") return;
      const blob = new Blob([JSON.stringify(this.receipts, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "stacktrim-sha256-receipts.json";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
}

export class App {
  static page = new StackTrimPage();
}

// Initialize DOM listeners & initial render
App.page.bindEvents();
App.page.render();
