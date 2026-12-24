// Compiles promises.schema.json into plain code, so that nothing loads the schema library
// while running. The pages get smaller, and work under a policy that forbids eval.
//   npm run build:validator
import { readFileSync, writeFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import standalone from "ajv/dist/standalone/index.js";
import addFormats from "ajv-formats";
import { buildSync } from "esbuild";

const folder = new URL("../packages/schema/", import.meta.url);

/** The validator's source, without writing it. A test compares it with the file. */
export function buildValidator() {
  const schema = JSON.parse(readFileSync(new URL("promises.schema.json", folder), "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strictTypes: false, code: { source: true } });
  addFormats.default(ajv);
  const built = buildSync({
    stdin: { contents: standalone.default(ajv, ajv.compile(schema)), resolveDir: folder.pathname, loader: "js" },
    bundle: true, format: "esm", target: "es2022", legalComments: "none", write: false,
  });
  return `// Made from promises.schema.json by tools/build-validator.mjs. Do not edit.\n${built.outputFiles[0].text}`;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  writeFileSync(new URL("src/validator.js", folder), buildValidator());
}
