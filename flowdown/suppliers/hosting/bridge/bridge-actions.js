// The read this site shares with other agent sites, through its action bridge. The bridge
// loads this file in a hidden frame on this site's origin, which has no page.
import { SiteActions } from "../site-actions.js";

/**
 * Shares the published promises with any site that calls this network.
 */
class BridgeActions {
  /**
   * The private-context field that carries the file. Each company uses its own, so a
   * caller can collect several.
   */
  static FIELD = "promises_hosting";

  /**
   * Register the shared read. It returns only what promises.json already publishes, so
   * every site may call it.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      ...SiteActions.definition(),
      availability: "bridge",
      callerOrigins: ["*"],
      slyData: {
        writes: [BridgeActions.FIELD],
      },
      execute: BridgeActions.readPromises,
    });
  }

  /**
   * Read the promises. The calling site's code also gets the exact file as private
   * context, so it never depends on a model copying values correctly.
   *
   * :return: A promise of the page action's result, with the file in sly_data.
   */
  static async readPromises() {
    const result = await SiteActions.readPromises();
    if (!result.ok) {
      return result;
    }
    return {
      ...result,
      sly_data: {
        [BridgeActions.FIELD]: result.promises,
      },
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
