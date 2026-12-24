import type { PromisesFile } from "./types.ts";
import matchesSchema from "./validator.js";

export * from "./types.ts";

export type Validation =
  | { ok: true; file: PromisesFile }
  | { ok: false; errors: string[] };

/** Check parsed JSON against the promises.json format. It never throws. */
export function validatePromises(data: unknown): Validation {
  if (matchesSchema(data)) return { ok: true, file: data as PromisesFile };
  const errors = (matchesSchema.errors ?? [])
    // "if" only repeats that a branch failed. The branch's own error says why.
    .filter((error) => error.keyword !== "if")
    .map((error) => `${error.instancePath || "/"} ${error.message}`);
  return { ok: false, errors };
}
