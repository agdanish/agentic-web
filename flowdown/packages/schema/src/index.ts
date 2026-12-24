import { Ajv2020 } from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";
import schema from "../promises.schema.json" with { type: "json" };
import type { PromisesFile } from "./types.ts";

export * from "./types.ts";

// ajv-formats is CommonJS, so its types put the function under "default".
const addFormats = addFormatsModule as unknown as typeof addFormatsModule.default;

const ajv = new Ajv2020({ allErrors: true, strictTypes: false });
addFormats(ajv);
const matchesSchema = ajv.compile<PromisesFile>(schema);

export type Validation =
  | { ok: true; file: PromisesFile }
  | { ok: false; errors: string[] };

/** Check parsed JSON against the promises.json format. It never throws. */
export function validatePromises(data: unknown): Validation {
  if (matchesSchema(data)) return { ok: true, file: data };
  const errors = (matchesSchema.errors ?? [])
    // "if" only repeats that a branch failed. The branch's own error says why.
    .filter((error) => error.keyword !== "if")
    .map((error) => `${error.instancePath || "/"} ${error.message}`);
  return { ok: false, errors };
}
