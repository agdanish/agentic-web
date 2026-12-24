// Registers the page's operations with the agent runtime. agent-manifest.json loads this
// module, and the model sees them as website_<name>.
import { checkFiles, page } from "./flowdown.js";
import { checkFilesDefinition } from "./bridge/check-definition.js";

/**
 * Describes the page's operations as actions the agents can call.
 */
export class SiteActions {
  /**
   * Register the actions with the runtime.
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
    actions.register({
      name: "prepare_company_check",
      description: "Put another company's web address in the page's box, ready to check. Reads no site: the visitor presses the button and agrees to each step themselves. Returns {ok: false, reason} for an address that cannot be used.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["address"],
        properties: {
          address: {
            type: "string",
            minLength: 4,
            maxLength: 200,
            description: "The company's web address, such as https://company.com.",
          },
        },
      },
      execute: SiteActions.prepare,
    });
    actions.register({
      name: "get_fixes",
      description: "Read what to ask each supplier, and which promises the company can honestly make, for the results on the page now. Gives both sides' exact words, whom to ask through, and the wording for each promise the company can keep on every plan. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      execute: SiteActions.fixes,
    });
    actions.register({ ...checkFilesDefinition, execute: checkFiles });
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

  /**
   * Fill in the address box.
   *
   * :param args: The validated address.
   * :return: What the visitor does next, or {ok: false, reason}.
   */
  static prepare(args) {
    return page.prepareAddress(args.address);
  }

  /**
   * Read the repairs and the promises the company can keep.
   *
   * :return: The page's facts for a message or a new promise.
   */
  static fixes() {
    return page.fixes();
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
