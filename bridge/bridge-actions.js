// Public read-only actions shared by StackTrim with any calling Open Agentic Website
// through its action bridge. Never exposes visitor-local state or private budget caps.
import {
  SUBSCRIPTION_CATALOG,
  OPEN_ALTERNATIVES_DIRECTORY,
  catalogIds,
  formatUsd,
  auditSubscriptions,
  computeBreakeven,
} from "../js/stack-engine.js";

class BridgeActions {
  // Public benchmark catalog & deterministic calculators return only public facts,
  // never personal state, so every open agentic site may call them safely.
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getDeskStateAction());
    actions.register(BridgeActions.auditOverlapCatalogAction());
    actions.register(BridgeActions.computeBreakevenAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description:
        "Read StackTrim's public AI/SaaS subscription catalog, standard monthly prices, capability tags, and open-web BYOK alternatives directory. Changes nothing and exposes no visitor-private data.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => ({
        siteUrl: "https://ttth001.github.io/stacktrim/",
        catalog: SUBSCRIPTION_CATALOG.map((item) => ({
          id: item.id,
          name: item.name,
          vendor: item.vendor,
          monthlyUsd: item.monthlyUsd,
          monthlyFormatted: formatUsd(item.monthlyUsd),
          capabilities: [...item.capabilities],
          openAlternative: item.openAlternative,
        })),
        openAlternatives: OPEN_ALTERNATIVES_DIRECTORY.map((a) => ({ ...a, replaces: [...a.replaces] })),
      }),
    };
  }

  static auditOverlapCatalogAction() {
    return {
      name: "audit_overlap_catalog",
      description:
        "Deterministically audit any list of subscription IDs for capability overlap, redundant monthly spend, and recommended trim candidates.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["subscriptionIds"],
        properties: {
          subscriptionIds: {
            type: "array",
            minItems: 1,
            maxItems: 12,
            items: {
              type: "string",
              enum: catalogIds(),
            },
            description: "Catalog subscription IDs from website_get_desk_state.",
          },
          monthlyInputMTokens: {
            type: "number",
            minimum: 0,
            maximum: 500,
            description: "Optional monthly input volume in millions of tokens.",
          },
          monthlyOutputMTokens: {
            type: "number",
            minimum: 0,
            maximum: 100,
            description: "Optional monthly output volume in millions of tokens.",
          },
        },
      },
      execute: (args) =>
        auditSubscriptions(
          args.subscriptionIds,
          args.monthlyInputMTokens ?? 8,
          args.monthlyOutputMTokens ?? 2,
        ),
    };
  }

  static computeBreakevenAction() {
    return {
      name: "compute_breakeven",
      description:
        "Deterministically compare a flat monthly subscription cost against pay-as-you-go BYOK API token rates and return the break-even volume and verdict.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["monthlySubscriptionUsd", "monthlyInputMTokens", "monthlyOutputMTokens"],
        properties: {
          monthlySubscriptionUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 5000,
            description: "Flat monthly subscription fee in USD.",
          },
          monthlyInputMTokens: {
            type: "number",
            minimum: 0,
            maximum: 500,
            description: "Estimated monthly input volume in millions of tokens.",
          },
          monthlyOutputMTokens: {
            type: "number",
            minimum: 0,
            maximum: 100,
            description: "Estimated monthly output volume in millions of tokens.",
          },
          apiInputUsdPerM: {
            type: "number",
            minimum: 0,
            maximum: 200,
            description: "Optional BYOK API input rate in USD per 1M tokens.",
          },
          apiOutputUsdPerM: {
            type: "number",
            minimum: 0,
            maximum: 500,
            description: "Optional BYOK API output rate in USD per 1M tokens.",
          },
        },
      },
      execute: (args) => computeBreakeven(args),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
