// Registers StackTrim's local website actions with the Open Agentic Web runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getDeskStateAction());
    actions.register(SiteActions.auditOverlapCatalogAction());
    actions.register(SiteActions.computeBreakevenAction());
    actions.register(SiteActions.addSubscriptionAction());
    actions.register(SiteActions.deselectSubscriptionAction());
    actions.register(SiteActions.updateWorkloadAction());
    actions.register(SiteActions.commitTrimPlanAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description:
        "Read the full subscription catalog, the visitor's active subscription stack, overlap audit, current version, workload, partner links, and latest committed receipt. Call before answering about prices, overlaps, partners, or before committing a trim plan.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static auditOverlapCatalogAction() {
    return {
      name: "audit_overlap_catalog",
      description:
        "Run a read-only overlap and redundancy audit on any custom list of subscription IDs without changing the visitor's active stack on the page.",
      effect: "read",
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
              enum: App.page.catalogIds(),
            },
            description: "Subscription IDs from website_get_desk_state to audit.",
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
        App.page.auditCatalogIds(
          args.subscriptionIds,
          args.monthlyInputMTokens,
          args.monthlyOutputMTokens,
        ),
    };
  }

  static computeBreakevenAction() {
    return {
      name: "compute_breakeven",
      description:
        "Calculate the exact pay-as-you-go BYOK API monthly cost, break-even token threshold, and KEEP_SUBSCRIPTION vs SWITCH_TO_BYOK_API verdict without modifying page state.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["monthlySubscriptionUsd", "monthlyInputMTokens", "monthlyOutputMTokens"],
        properties: {
          monthlySubscriptionUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 5000,
            description: "Total monthly flat subscription fee in USD.",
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
            description: "Optional BYOK API input rate in USD per 1M tokens (default 0.60).",
          },
          apiOutputUsdPerM: {
            type: "number",
            minimum: 0,
            maximum: 500,
            description: "Optional BYOK API output rate in USD per 1M tokens (default 2.40).",
          },
        },
      },
      execute: (args) => App.page.calculateBreakeven(args),
    };
  }

  static addSubscriptionAction() {
    return {
      name: "add_subscription",
      description:
        "Call only when the visitor asks to add a subscription to their visible stack. Uses a valid id from website_get_desk_state. Returns updated version and overlap audit.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Catalog subscription id from website_get_desk_state.",
          },
        },
      },
      execute: (args) => App.page.addSubscription(args.id),
    };
  }

  static deselectSubscriptionAction() {
    return {
      name: "deselect_subscription",
      description:
        "Call only when the visitor asks to uncheck or deselect a subscription from their visible workspace stack (reversible on the page). Returns updated version and overlap audit.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Catalog subscription id currently selected in the visitor's stack.",
          },
        },
      },
      execute: (args) => App.page.removeSubscription(args.id),
    };
  }

  static updateWorkloadAction() {
    return {
      name: "update_workload",
      description:
        "Call only when the visitor asks to change their estimated monthly input/output token workload on the page. Returns updated version and BYOK comparison.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["monthlyInputMTokens", "monthlyOutputMTokens"],
        properties: {
          monthlyInputMTokens: {
            type: "number",
            minimum: 0,
            maximum: 500,
            description: "Monthly input volume in millions of tokens.",
          },
          monthlyOutputMTokens: {
            type: "number",
            minimum: 0,
            maximum: 100,
            description: "Monthly output volume in millions of tokens.",
          },
        },
      },
      execute: (args) => App.page.updateWorkload(args.monthlyInputMTokens, args.monthlyOutputMTokens),
    };
  }

  static commitTrimPlanAction() {
    return {
      name: "commit_trim_plan",
      description:
        "Seal a SHA-256 hash-chained Trim Plan Receipt and remove the flagged redundant subscriptions from the stack. Always call website_get_desk_state first in the same turn to obtain the current version and exact trimSavingsAnnualUsd. The browser asks the visitor to confirm before executing. Also stores a local private receipt seal code in sly_data.",
      effect: "irreversible",
      slyData: {
        writes: ["private_receipt_code"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["planLabel", "expectedVersion"],
        properties: {
          planLabel: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Short name for this committed savings plan (e.g. 'Q1 AI Budget Cut').",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest stack version from website_get_desk_state or the last stack edit in this turn.",
          },
          expectedAnnualSavingsUsd: {
            type: "number",
            minimum: 0,
            description: "Optional exact trimSavingsAnnualUsd from website_get_desk_state to guard against savings drift.",
          },
        },
      },
      execute: (args) => App.page.commitTrimPlan(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
