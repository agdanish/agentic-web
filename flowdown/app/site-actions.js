// Registers the page's check with the agent runtime. agent-manifest.json loads this
// module, and the model sees the action as website_check_privacy_chain.
import { page } from "./flowdown.js";

/**
 * Describes the page's one operation as an action the agent can call.
 */
export class SiteActions {
  /**
   * Register the action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      name: "check_privacy_chain",
      description: "Compare Pebble HR's privacy promises with those of every supplier in its chain, and show the results on the page. It uses the exact promises files the companies' agents sent to this page, which you cannot see. Call it in a step after the companies have replied, never in the same step. The files stay until the page is reloaded. Returns a verdict per promise per supplier (kept, broken, not_stated or out_of_scope) with a reason, path and, where needed, a suggested repair and a question to send, which companies' files are missing, and the companies' page links.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["plan", "dataTypes"],
        properties: {
          plan: {
            type: "string",
            enum: ["standard", "enterprise"],
            description: "The customer's Pebble HR plan.",
          },
          dataTypes: {
            type: "array",
            minItems: 1,
            maxItems: 3,
            items: {
              type: "string",
              enum: ["name", "email", "salary"],
            },
            description: "The customer's data types.",
          },
        },
      },
      slyData: {
        reads: page.fields,
      },
      execute: SiteActions.check,
    });
  }

  /**
   * Run the page's own check on the files in the private context.
   *
   * :param args: The validated plan and dataTypes.
   * :param context: The call details, with the companies' files in slyData.
   * :return: The results, or {ok: false, reason} when Pebble HR's file is not here.
   */
  static check(args, context) {
    return page.checkLive(args, context?.slyData || {});
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
