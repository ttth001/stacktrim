// End-to-end integration tests for StackTrim using the real Open Agentic Web runtime,
// real page controller, real bridge actions, and ScriptedModel (no API key needed).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const NETWORK_NAME = "stacktrim_desk";
const BASE = "http://localhost:8080";
const CALL_BUDGET = 16000;

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  `${BASE}/`,
);
globalThis.Option = StubOption;

const { registerActions } = await import("../site-actions.js");
const { registerActions: registerBridgeActions } = await import("../bridge/bridge-actions.js");
const { AssistantMount } = await import("../site.js");
const { App } = await import("../script.js");

async function loadBundle() {
  const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  return { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };
}

function scope() {
  return { base: BASE, network: NETWORK_NAME };
}

async function buildRegistry() {
  const registry = new ActionRegistry();
  await registerActions({ register: registry.register.bind(registry, scope()) });
  return registry;
}

function makeCtx(loaded, registry, model, confirm) {
  return {
    network: loaded.network,
    manifest: loaded.manifest,
    actions: registry,
    baseOrigin: BASE,
    displayOrigin: new URL(BASE).host,
    trace: new TraceBus(),
    isTop: true,
    frontMan: loaded.network.findFrontMan(),
    history: [],
    llm: model,
    confirmWebsiteActions: confirm,
  };
}

function findRef(registry, name) {
  for (const entry of registry.catalog(scope())) {
    if (entry.name === name) return entry.ref;
  }
  throw new Error(`Missing action ${name}`);
}

test("network validates cleanly and fits within call character budget", async () => {
  const loaded = await loadBundle();
  const validation = validateNetwork(loaded.network);
  assert.deepEqual(validation.errors, []);
  assert.equal(loaded.network.findFrontMan(), "stacktrim_concierge");

  const registry = await buildRegistry();
  const ctx = makeCtx(loaded, registry, new ScriptedModel([]), async () => true);
  for (const name of ["stacktrim_concierge", "trim_commit_specialist", "open_web_scout"]) {
    const spec = loaded.network.getAgentSpec(name);
    const table = await buildToolTable(ctx, spec, [], null);
    const totalChars = (spec.instructions || "").length + JSON.stringify(table.toolSchemas).length;
    assert.ok(totalChars <= CALL_BUDGET, `${name} exceeded CALL_BUDGET: ${totalChars}`);
  }
});

test("every manifest agentTool is registered local-only and bridge exposes 3 public reads", async () => {
  const loaded = await loadBundle();
  const registry = await buildRegistry();
  const localCatalog = registry.catalog(scope());
  const localNames = new Set(localCatalog.map((e) => e.name));
  for (const toolName of loaded.manifest.actions.agentTools) {
    assert.ok(localNames.has(toolName), `agentTool ${toolName} missing from site-actions.js`);
  }

  const bridgeReg = new ActionRegistry();
  await registerBridgeActions({ register: bridgeReg.register.bind(bridgeReg, scope()) });
  const bridgeEntries = bridgeReg.catalog(scope());
  assert.deepEqual(
    bridgeEntries.map((e) => e.name).sort(),
    ["audit_overlap_catalog", "compute_breakeven", "get_desk_state"],
  );
  for (const e of bridgeEntries) {
    assert.equal(e.effect, "read");
  }
});

test("front agent runs get_desk_state and compute_breakeven via ScriptedModel", async () => {
  const loaded = await loadBundle();
  const registry = await buildRegistry();
  const model = new ScriptedModel([
    { tool: "website_get_desk_state", arguments: {} },
    {
      tool: "website_compute_breakeven",
      arguments: {
        monthlySubscriptionUsd: 180,
        monthlyInputMTokens: 12,
        monthlyOutputMTokens: 2.5,
        apiInputUsdPerM: 0.6,
        apiOutputUsdPerM: 2.4,
      },
    },
    { text: "Your $180/mo stack costs $13.20/mo via BYOK API — switching saves $166.80/mo." },
  ]);

  const ctx = makeCtx(loaded, registry, model, async () => true);
  const res = await runAgent(ctx, "stacktrim_concierge", "Audit my stack and check BYOK cost", null, 0);
  assert.match(res.text, /166\.80/);
  const toolRes = model.toolResults(2);
  assert.equal(toolRes[0].status, "succeeded");
  assert.equal(toolRes[1].status, "succeeded");
  assert.equal(toolRes[1].result.verdict, "SWITCH_TO_BYOK_API");
});

test("reversible writes update state, bump version, and refuse invalid inputs cleanly", async () => {
  const registry = await buildRegistry();
  const before = App.page.getState();

  const addRes = App.page.addSubscription("midjourney-standard");
  assert.equal(addRes.ok, true);
  assert.equal(addRes.version, before.version + 1);

  const dupRes = App.page.addSubscription("midjourney-standard");
  assert.equal(dupRes.ok, false);
  assert.equal(App.page.version, before.version + 1);

  const remRes = App.page.removeSubscription("midjourney-standard");
  assert.equal(remRes.ok, true);
  assert.equal(remRes.version, before.version + 2);

  const badWorkload = App.page.updateWorkload(-5, 2);
  assert.equal(badWorkload.ok, false);
  assert.equal(App.page.version, before.version + 2);
});

test("commit_trim_plan requires confirmation, enforces version/savings checks, and seals verifiable SHA-256 chain", async () => {
  App.page.loadPreset("overloaded-dev");
  const state = App.page.getState();
  const registry = await buildRegistry();
  const loaded = await loadBundle();

  // Hidden without confirm callback
  const ctxNoConfirm = makeCtx(loaded, registry, new ScriptedModel([]), undefined);
  const spec = loaded.network.getAgentSpec("trim_commit_specialist");
  const tableNoConfirm = await buildToolTable(ctxNoConfirm, spec, [], null);
  assert.equal(tableNoConfirm.toolByName.has("website_commit_trim_plan"), false);

  // Dialog refuses stale version
  const staleDialog = AssistantMount.dialogContent({
    action: "commit_trim_plan",
    origin: BASE,
    effect: "irreversible",
    arguments: {
      planLabel: "Stale Attempt",
      expectedVersion: state.version - 1,
      expectedAnnualSavingsUsd: state.activeAudit.trimSavingsAnnualUsd,
    },
  });
  assert.ok(staleDialog.refusal);

  // Dialog refuses savings mismatch
  const mismatchDialog = AssistantMount.dialogContent({
    action: "commit_trim_plan",
    origin: BASE,
    effect: "irreversible",
    arguments: {
      planLabel: "Wrong Savings",
      expectedVersion: state.version,
      expectedAnnualSavingsUsd: 9999,
    },
  });
  assert.ok(mismatchDialog.refusal);

  // Valid dialog populates readable fields
  const validArgs = {
    planLabel: "Q1 AI Trim Plan",
    expectedVersion: state.version,
    expectedAnnualSavingsUsd: state.activeAudit.trimSavingsAnnualUsd,
  };
  const okDialog = AssistantMount.dialogContent({
    action: "commit_trim_plan",
    origin: BASE,
    effect: "irreversible",
    arguments: validArgs,
  });
  assert.equal(okDialog.refusal, undefined);
  assert.equal(okDialog.details["Plan label"], "Q1 AI Trim Plan");

  // Declining leaves state untouched
  const planDecline = registry.prepare({
    kind: "action",
    action: findRef(registry, "commit_trim_plan"),
    arguments: validArgs,
  });
  const decReceipts = await registry.execute(planDecline, async () => false, "decline-test");
  assert.equal(decReceipts, null);
  assert.equal(App.page.receipts.length, 0);

  // Approving seals receipt with SHA-256 hash & isolates private sly_data code from model result
  const planApprove = registry.prepare({
    kind: "action",
    action: findRef(registry, "commit_trim_plan"),
    arguments: validArgs,
  });
  const appReceipts = await registry.execute(planApprove, async () => true, "approve-test");
  assert.equal(appReceipts[0].status, "succeeded", JSON.stringify(appReceipts[0]));
  assert.equal(appReceipts[0].result.ok, true);
  assert.match(appReceipts[0].result.sha256, /^[0-9a-f]{64}$/);
  assert.equal(Object.hasOwn(appReceipts[0].result, "sly_data"), false);
  assert.match(appReceipts[0].slyData.private_receipt_code, /^LOCAL-SEAL-/);
  assert.equal(App.page.receipts.length, 1);

  // Verify intact chain
  const intact = await App.page.verifyReceiptChain();
  assert.equal(intact.ok, true);
  assert.equal(intact.verifiedCount, 1);

  // 1-byte tampering detection
  const origLabel = App.page.receipts[0].planLabel;
  App.page.receipts[0].planLabel = "Q1 AI Trim Plan!";
  const tampered = await App.page.verifyReceiptChain();
  assert.equal(tampered.ok, false);
  App.page.receipts[0].planLabel = origLabel;
});
