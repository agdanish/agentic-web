import { checkChain, keepablePromises, suggestRepair } from "@flowdown/checker";
import { validatePromises } from "@flowdown/schema";

/**
 * Check files another site's agent collected itself. The first file is the company to check.
 * Each file is its JSON text, since the runtime passes no free-form objects.
 * Uses no page, no network and no AI, and keeps nothing.
 */
export function checkFiles({ files: texts, plan, dataTypes }: { files: string[]; plan: string; dataTypes: string[] }) {
  const files: unknown[] = [];
  for (const [index, text] of texts.entries()) {
    try {
      files.push(JSON.parse(text));
    } catch {
      return { ok: false, reason: `File ${index + 1} is not JSON. Pass the text of each promises.json unchanged.` };
    }
  }
  const root = validatePromises(files[0]);
  if (!root.ok) return { ok: false, reason: `The first file does not match the promises.json format: ${root.errors.join("; ")}` };
  const report = checkChain({ root: root.file.site, files, customer: { plan, dataTypes } });
  return {
    ok: true,
    company: report.rootName,
    results: report.results.map((result) => ({
      supplier: result.supplier.name, promise: result.promise, verdict: result.verdict, reason: result.reason, path: result.path,
      repair: suggestRepair(report, result)?.askSupplier ?? null,
    })),
    promisesTheCompanyCanKeep: keepablePromises(report.root, files).map(({ promise, current, value, brokenBy, unknown }) => ({ promise, today: current, canKeep: value, brokenBy, unknown })),
    warnings: report.warnings.map((warning) => warning.message),
  };
}
