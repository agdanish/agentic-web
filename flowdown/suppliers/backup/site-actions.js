// Registers this website's one operation with the agent runtime.
// agent-manifest.json loads this module through "actions.module". The name in
// "actions.agentTools" becomes the model tool website_get_privacy_promises.

/**
 * Describes the site's operations as actions the agents can call.
 */
export class SiteActions {
  /**
   * The published promises, next to this file.
   */
  static PROMISES = new URL("./promises.json", import.meta.url).href;

  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.definition());
  }

  /**
   * Describe the read. bridge/bridge-actions.js shares the same one with other sites.
   *
   * :return: The action definition.
   */
  static definition() {
    return {
      name: "get_privacy_promises",
      description: "Read Cellarstone Backup's published promises.json: its promises on data location, retention (days until deletion after the contract ends), AI training and breach notice, each with its source, and the suppliers it uses, with the data types and customer plans each one covers. For breach notice, clockStart own_awareness means the hours start when Cellarstone Backup itself finds out, and supplier_awareness when its supplier does. Changes nothing. Call it before answering any question about promises, data or suppliers, and again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readPromises,
    };
  }

  /**
   * Fetch the promises file, so an answer always uses the published version.
   *
   * :return: A promise of {ok: true, promises}, or {ok: false, reason} when the file cannot be read.
   */
  static async readPromises() {
    try {
      const response = await fetch(SiteActions.PROMISES, {
        cache: "no-cache",
      });
      if (!response.ok) {
        return {
          ok: false,
          reason: `promises.json answered ${response.status}, so the promises are not available now.`,
        };
      }
      return {
        ok: true,
        promises: await response.json(),
      };
    } catch {
      return {
        ok: false,
        reason: "promises.json could not be read, so the promises are not available now.",
      };
    }
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
