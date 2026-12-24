// The check this site shares with other agent sites, through its action bridge. The bridge
// loads this file in a hidden frame on this site's origin, which has no page.
import { checkFilesDefinition } from "./check-definition.js";
import { checkFiles } from "./checker.js";

/**
 * Shares the checker with any site that calls this network.
 */
class BridgeActions {
  /**
   * Register the shared check. It only computes on what the caller passes in, so every
   * site may call it.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      ...checkFilesDefinition,
      availability: "bridge",
      callerOrigins: ["*"],
      execute: checkFiles,
    });
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
