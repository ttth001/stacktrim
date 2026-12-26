// Pure deterministic subscription audit, capability overlap, break-even, and
// SHA-256 receipt logic for StackTrim. Zero DOM dependencies so index.html,
// bridge/bridge-actions.js, and Node tests share one source of truth.

export const SUBSCRIPTION_CATALOG = [
  {
    id: "chatgpt-plus",
    name: "ChatGPT Plus",
    vendor: "OpenAI",
    monthlyUsd: 20,
    capabilities: ["general-chat", "reasoning", "coding", "web-search"],
    apiEquivalentInPerM: 2.5,
    apiEquivalentOutPerM: 10.0,
    openAlternative: "BYOK via Mozilla Otari / OpenRouter + Open Agentic Web apps",
  },
  {
    id: "chatgpt-pro",
    name: "ChatGPT Pro",
    vendor: "OpenAI",
    monthlyUsd: 200,
    capabilities: ["general-chat", "reasoning", "coding", "deep-research", "web-search"],
    apiEquivalentInPerM: 15.0,
    apiEquivalentOutPerM: 60.0,
    openAlternative: "Tiered BYOK routing (pay-per-token reasoning only on hard steps)",
  },
  {
    id: "claude-pro",
    name: "Claude Pro",
    vendor: "Anthropic",
    monthlyUsd: 20,
    capabilities: ["general-chat", "reasoning", "coding", "writing"],
    apiEquivalentInPerM: 3.0,
    apiEquivalentOutPerM: 15.0,
    openAlternative: "Pay-as-you-go API + local browser BYOK runtime",
  },
  {
    id: "claude-max",
    name: "Claude Max (5x)",
    vendor: "Anthropic",
    monthlyUsd: 100,
    capabilities: ["general-chat", "reasoning", "coding", "writing", "agent-cli"],
    apiEquivalentInPerM: 3.0,
    apiEquivalentOutPerM: 15.0,
    openAlternative: "Metered API with hard monthly spend cap + open CLI tools",
  },
  {
    id: "cursor-pro",
    name: "Cursor Pro",
    vendor: "Anysphere",
    monthlyUsd: 20,
    capabilities: ["coding", "ide-autocomplete", "agent-cli"],
    apiEquivalentInPerM: 3.0,
    apiEquivalentOutPerM: 15.0,
    openAlternative: "Open IDE extensions + BYOK router (Otari / OpenRouter)",
  },
  {
    id: "github-copilot-pro",
    name: "GitHub Copilot Pro",
    vendor: "GitHub",
    monthlyUsd: 10,
    capabilities: ["coding", "ide-autocomplete"],
    apiEquivalentInPerM: 1.5,
    apiEquivalentOutPerM: 6.0,
    openAlternative: "Continue.dev / local FIM model or single coding seat",
  },
  {
    id: "windsurf-pro",
    name: "Windsurf Pro",
    vendor: "Codeium",
    monthlyUsd: 15,
    capabilities: ["coding", "ide-autocomplete", "agent-cli"],
    apiEquivalentInPerM: 2.0,
    apiEquivalentOutPerM: 8.0,
    openAlternative: "Consolidate to one coding seat or BYOK agent runtime",
  },
  {
    id: "gemini-ai-pro",
    name: "Google AI Pro",
    vendor: "Google",
    monthlyUsd: 20,
    capabilities: ["general-chat", "reasoning", "coding", "deep-research", "multimodal"],
    apiEquivalentInPerM: 1.25,
    apiEquivalentOutPerM: 5.0,
    openAlternative: "Google AI Studio pay-as-you-go / free tier + BYOK web apps",
  },
  {
    id: "perplexity-pro",
    name: "Perplexity Pro",
    vendor: "Perplexity",
    monthlyUsd: 20,
    capabilities: ["web-search", "deep-research"],
    apiEquivalentInPerM: 1.0,
    apiEquivalentOutPerM: 3.0,
    openAlternative: "Open Agentic Web specialist search peers (Rayo + grounded tools)",
  },
  {
    id: "notion-ai",
    name: "Notion AI Add-on",
    vendor: "Notion",
    monthlyUsd: 10,
    capabilities: ["writing", "general-chat"],
    apiEquivalentInPerM: 0.5,
    apiEquivalentOutPerM: 1.5,
    openAlternative: "Local Markdown + browser BYOK writing assistant",
  },
  {
    id: "midjourney-standard",
    name: "Midjourney Standard",
    vendor: "Midjourney",
    monthlyUsd: 30,
    capabilities: ["image-gen", "multimodal"],
    apiEquivalentInPerM: 0.0,
    apiEquivalentOutPerM: 0.0,
    openAlternative: "Pay-per-image Flux / SDXL open-weight API ($0.02-$0.04/img)",
  },
  {
    id: "v0-premium",
    name: "v0 Premium",
    vendor: "Vercel",
    monthlyUsd: 20,
    capabilities: ["coding", "ui-gen"],
    apiEquivalentInPerM: 2.0,
    apiEquivalentOutPerM: 8.0,
    openAlternative: "Static HTML/CSS/JS built with existing coding agent + GitHub Pages",
  },
];

export const CAPABILITY_LABELS = {
  "general-chat": "General Chat",
  "reasoning": "Deep Reasoning",
  "coding": "Code Generation",
  "ide-autocomplete": "IDE Autocomplete",
  "agent-cli": "Autonomous Coding Agent",
  "web-search": "Grounded Web Search",
  "deep-research": "Deep Research",
  "writing": "Long-Form Writing",
  "multimodal": "Multimodal Analysis",
  "image-gen": "Image Generation",
  "ui-gen": "UI Prototyping",
};

export const OPEN_ALTERNATIVES_DIRECTORY = [
  {
    category: "LLM Router & BYOK Gateway",
    name: "Mozilla Otari (otari.ai)",
    pricingModel: "Pay-as-you-go with hard spend limits, zero subscription lock-in",
    replaces: ["chatgpt-plus", "claude-pro", "gemini-ai-pro"],
    url: "https://otari.ai",
  },
  {
    category: "Verified Open Agentic Directory",
    name: "Pinned Agent Network Index",
    pricingModel: "Free vetted index of open agentic websites with SHA-256 lock fingerprints",
    replaces: ["perplexity-pro", "notion-ai"],
    url: "https://kaushik-srinivasan.github.io/pinned/",
  },
  {
    category: "Live Cloud & Model Rate Cards",
    name: "Pricing Beacon",
    pricingModel: "Free SHA-256 verifiable rate cards & live OpenRouter pricing lookup",
    replaces: ["perplexity-pro", "chatgpt-pro"],
    url: "https://pricing-beacon-hub.github.io/",
  },
  {
    category: "Zero-Server Static Hosting",
    name: "GitHub Pages + Worldwide Agentic Web Runtime",
    pricingModel: "$0/month static hosting; visitors bring their own LLM key",
    replaces: ["v0-premium", "notion-ai"],
    url: "https://worldwideagenticweb.org/",
  },
];

export const PRESET_STACKS = {
  "overloaded-dev": {
    label: "Overloaded AI Developer ($180/mo)",
    ids: ["claude-max", "chatgpt-plus", "cursor-pro", "github-copilot-pro", "perplexity-pro", "notion-ai"],
    monthlyInputMTokens: 12,
    monthlyOutputMTokens: 2.5,
  },
  "indie-builder": {
    label: "Indie Maker Stack ($115/mo)",
    ids: ["chatgpt-plus", "claude-pro", "windsurf-pro", "gemini-ai-pro", "perplexity-pro", "v0-premium"],
    monthlyInputMTokens: 8,
    monthlyOutputMTokens: 1.8,
  },
  "research-creator": {
    label: "Research & Creator ($90/mo)",
    ids: ["chatgpt-plus", "claude-pro", "perplexity-pro", "midjourney-standard"],
    monthlyInputMTokens: 4,
    monthlyOutputMTokens: 1.0,
  },
};

export const CATALOG_BY_ID = Object.fromEntries(SUBSCRIPTION_CATALOG.map((item) => [item.id, item]));

export function catalogIds() {
  return SUBSCRIPTION_CATALOG.map((item) => item.id);
}

export function formatUsd(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

export function normalizeWorkload(inputMTokens, outputMTokens) {
  const inM = Number(inputMTokens);
  const outM = Number(outputMTokens);
  if (!Number.isFinite(inM) || inM < 0 || inM > 500) {
    return { ok: false, field: "monthlyInputMTokens", reason: "Monthly input volume must be between 0 and 500 million tokens." };
  }
  if (!Number.isFinite(outM) || outM < 0 || outM > 100) {
    return { ok: false, field: "monthlyOutputMTokens", reason: "Monthly output volume must be between 0 and 100 million tokens." };
  }
  return {
    ok: true,
    monthlyInputMTokens: Math.round(inM * 100) / 100,
    monthlyOutputMTokens: Math.round(outM * 100) / 100,
  };
}

/**
 * Deterministic break-even calculator comparing a flat monthly subscription
 * against pay-as-you-go BYOK API pricing.
 */
export function computeBreakeven({
  monthlySubscriptionUsd,
  monthlyInputMTokens,
  monthlyOutputMTokens,
  apiInputUsdPerM = 0.6,
  apiOutputUsdPerM = 2.4,
}) {
  const sub = Number(monthlySubscriptionUsd);
  const inM = Number(monthlyInputMTokens);
  const outM = Number(monthlyOutputMTokens);
  const inRate = Number(apiInputUsdPerM);
  const outRate = Number(apiOutputUsdPerM);

  if (!Number.isFinite(sub) || sub <= 0 || sub > 5000) {
    return { ok: false, field: "monthlySubscriptionUsd", reason: "Monthly subscription cost must be between $0.01 and $5,000." };
  }
  if (!Number.isFinite(inM) || inM < 0 || inM > 500) {
    return { ok: false, field: "monthlyInputMTokens", reason: "Monthly input volume must be between 0 and 500M tokens." };
  }
  if (!Number.isFinite(outM) || outM < 0 || outM > 100) {
    return { ok: false, field: "monthlyOutputMTokens", reason: "Monthly output volume must be between 0 and 100M tokens." };
  }
  if (!Number.isFinite(inRate) || inRate < 0 || inRate > 200 || !Number.isFinite(outRate) || outRate < 0 || outRate > 500) {
    return { ok: false, field: "apiInputUsdPerM", reason: "API unit prices must be non-negative realistic rates per 1M tokens." };
  }

  const estimatedByokMonthlyUsd = Math.round((inM * inRate + outM * outRate) * 100) / 100;
  const monthlyDeltaUsd = Math.round((sub - estimatedByokMonthlyUsd) * 100) / 100;
  const annualDeltaUsd = Math.round(monthlyDeltaUsd * 12 * 100) / 100;

  // Blended cost per 1M total tokens assuming visitor's current in:out ratio (default 4:1 if zero usage)
  const totalM = inM + outM;
  const inShare = totalM > 0 ? inM / totalM : 0.8;
  const outShare = totalM > 0 ? outM / totalM : 0.2;
  const blendedRatePerM = inShare * inRate + outShare * outRate;
  const breakEvenTotalMTokens = blendedRatePerM > 0
    ? Math.round((sub / blendedRatePerM) * 100) / 100
    : null;

  const verdict = monthlyDeltaUsd > 2
    ? "SWITCH_TO_BYOK_API"
    : monthlyDeltaUsd < -2
      ? "KEEP_SUBSCRIPTION"
      : "BREAK_EVEN";

  return {
    ok: true,
    monthlySubscriptionUsd: sub,
    monthlySubscriptionFormatted: formatUsd(sub),
    estimatedByokMonthlyUsd,
    estimatedByokMonthlyFormatted: formatUsd(estimatedByokMonthlyUsd),
    monthlySavingsWithByokUsd: Math.max(0, monthlyDeltaUsd),
    monthlySavingsWithByokFormatted: formatUsd(Math.max(0, monthlyDeltaUsd)),
    annualSavingsWithByokUsd: Math.max(0, annualDeltaUsd),
    annualSavingsWithByokFormatted: formatUsd(Math.max(0, annualDeltaUsd)),
    blendedRatePerMUsd: Math.round(blendedRatePerM * 1000) / 1000,
    breakEvenTotalMTokens,
    verdict,
  };
}

/**
 * Deterministic subscription overlap & redundancy auditor.
 * Identifies overlapping capabilities across active subscriptions and picks
 * the single highest-value anchor seat per overlapping cluster so redundant seats
 * can be flagged for trimming.
 */
export function auditSubscriptions(selectedIds, monthlyInputMTokens = 8, monthlyOutputMTokens = 2) {
  const uniqueIds = [];
  const seen = new Set();
  for (const id of selectedIds || []) {
    if (!CATALOG_BY_ID[id]) {
      return { ok: false, field: "subscriptionIds", reason: `Unknown subscription id "${id}".` };
    }
    if (!seen.has(id)) {
      seen.add(id);
      uniqueIds.push(id);
    }
  }

  const items = uniqueIds.map((id) => CATALOG_BY_ID[id]);
  const currentMonthlyUsd = items.reduce((sum, item) => sum + item.monthlyUsd, 0);
  const currentAnnualUsd = currentMonthlyUsd * 12;

  // Build capability overlap matrix
  const capMap = {};
  for (const item of items) {
    for (const cap of item.capabilities) {
      if (!capMap[cap]) capMap[cap] = [];
      capMap[cap].push({ id: item.id, name: item.name, monthlyUsd: item.monthlyUsd });
    }
  }

  const overlappingCapabilities = Object.entries(capMap)
    .filter(([, holders]) => holders.length > 1)
    .map(([cap, holders]) => ({
      capability: cap,
      label: CAPABILITY_LABELS[cap] || cap,
      count: holders.length,
      subscriptions: holders.map((h) => h.name),
      combinedMonthlyUsd: holders.reduce((s, h) => s + h.monthlyUsd, 0),
    }))
    .sort((a, b) => b.count - a.count || b.combinedMonthlyUsd - a.combinedMonthlyUsd);

  // Greedy minimum-cost capability cover: keep lowest-cost seats that preserve
  // every distinct capability in the user's stack, flagging redundant higher-cost duplicates.
  const allCaps = new Set(Object.keys(capMap));
  const covered = new Set();
  const recommendedKeep = [];
  const remaining = [...items];

  while (covered.size < allCaps.size && remaining.length > 0) {
    remaining.sort((a, b) => {
      const aGain = a.capabilities.filter((c) => !covered.has(c)).length;
      const bGain = b.capabilities.filter((c) => !covered.has(c)).length;
      const aRatio = aGain / Math.max(1, a.monthlyUsd);
      const bRatio = bGain / Math.max(1, b.monthlyUsd);
      if (bRatio !== aRatio) return bRatio - aRatio;
      return a.monthlyUsd - b.monthlyUsd;
    });
    const best = remaining.shift();
    const gain = best.capabilities.filter((c) => !covered.has(c)).length;
    if (gain > 0) {
      recommendedKeep.push(best);
      for (const c of best.capabilities) covered.add(c);
    }
  }

  const keepIds = new Set(recommendedKeep.map((i) => i.id));
  const recommendedTrim = items.filter((item) => !keepIds.has(item.id));

  // Additionally flag ultra-expensive tiers ($100+) if BYOK API at user's workload is cheaper
  const byokBench = computeBreakeven({
    monthlySubscriptionUsd: Math.max(1, currentMonthlyUsd),
    monthlyInputMTokens,
    monthlyOutputMTokens,
    apiInputUsdPerM: 0.8,
    apiOutputUsdPerM: 3.2,
  });

  const trimSavingsMonthlyUsd = recommendedTrim.reduce((sum, item) => sum + item.monthlyUsd, 0);
  const trimmedMonthlyUsd = currentMonthlyUsd - trimSavingsMonthlyUsd;
  const trimSavingsAnnualUsd = trimSavingsMonthlyUsd * 12;

  return {
    ok: true,
    subscriptionCount: items.length,
    subscriptions: items.map((i) => ({
      id: i.id,
      name: i.name,
      vendor: i.vendor,
      monthlyUsd: i.monthlyUsd,
      monthlyFormatted: formatUsd(i.monthlyUsd),
      capabilities: i.capabilities,
      openAlternative: i.openAlternative,
    })),
    currentMonthlyUsd,
    currentMonthlyFormatted: formatUsd(currentMonthlyUsd),
    currentAnnualUsd,
    currentAnnualFormatted: formatUsd(currentAnnualUsd),
    trimmedMonthlyUsd,
    trimmedMonthlyFormatted: formatUsd(trimmedMonthlyUsd),
    trimSavingsMonthlyUsd,
    trimSavingsMonthlyFormatted: formatUsd(trimSavingsMonthlyUsd),
    trimSavingsAnnualUsd,
    trimSavingsAnnualFormatted: formatUsd(trimSavingsAnnualUsd),
    overlappingCapabilities,
    recommendedKeep: recommendedKeep.map((i) => ({ id: i.id, name: i.name, monthlyUsd: i.monthlyUsd })),
    recommendedTrim: recommendedTrim.map((i) => ({
      id: i.id,
      name: i.name,
      monthlyUsd: i.monthlyUsd,
      reason: `Capabilities (${i.capabilities.map((c) => CAPABILITY_LABELS[c] || c).join(", ")}) already covered by lower-cost seats in your stack.`,
      openAlternative: i.openAlternative,
    })),
    byokComparison: byokBench.ok ? byokBench : null,
  };
}

/**
 * Deterministic SHA-256 digest helper using Web Crypto API (works in browsers & Node 22+).
 */
export async function sha256Hex(payload) {
  const bytes = new TextEncoder().encode(typeof payload === "string" ? payload : JSON.stringify(payload));
  const hashBuf = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Build canonical payload for a committed trim plan receipt so 1-byte tampering
 * can be deterministically detected later.
 */
export function canonicalReceiptBody(receipt) {
  return JSON.stringify({
    receiptId: receipt.receiptId,
    planLabel: receipt.planLabel,
    createdAt: receipt.createdAt,
    previousHash: receipt.previousHash,
    versionLocked: receipt.versionLocked,
    trimmedIds: receipt.trimmedIds,
    keptIds: receipt.keptIds,
    monthlySavingsUsd: receipt.monthlySavingsUsd,
    annualSavingsUsd: receipt.annualSavingsUsd,
  });
}
