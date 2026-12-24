import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { checkChain, keepablePromises, plansAndData, PROMISE_LABELS, siteKey, suggestRepair, type Result } from "@flowdown/checker";
import { validatePromises, type PromisesFile } from "@flowdown/schema";
import { followChain, readAddress, readFile } from "../../app/src/follow.ts";
import { plainValue, VERDICT_LABELS } from "../../app/src/words.ts";

const HELP = `Check a company's privacy promises against its suppliers', and theirs.

  node flowdown.mjs https://your-company.com
  node flowdown.mjs --file promises.json      check a file before you publish it

Options
  --strict        also fail when a promise cannot be confirmed
  --json          print the results as JSON
  --at A=B        read site A from address B, for trying it on one computer
  --help          show this text

Reads only the public promises.json of the company and its suppliers. Checks every plan
and data type in the company's file.

Exit codes: 0 nothing broken, 1 a promise is broken (or not confirmed, with --strict),
2 the check could not run`;

/** A mistake in the input, or a first file that cannot be read. */
class CannotRun extends Error {}

/** The worst result for each promise and supplier, over all plans, with the plans it applies to. */
interface Finding {
  result: Result;
  plans: string[];
  fix: string;
}

async function firstFile(target: string | undefined, file: string | undefined, book: Map<string, string>): Promise<PromisesFile> {
  if (!target === !file) throw new CannotRun("Give one web address, or --file with a promises.json. See --help.");
  try {
    if (!file) return await readFile(readAddress(target!, book), book);
    const checked = validatePromises(JSON.parse(readFileSync(file, "utf8")));
    if (!checked.ok) throw new Error(`it does not match the format:\n  ${checked.errors.join("\n  ")}`);
    return checked.file;
  } catch (error) {
    throw new CannotRun(`Cannot check ${file ?? target}: ${(error as Error).message}`);
  }
}

function findings(root: string, files: PromisesFile[], first: PromisesFile): Finding[] {
  const { plans, dataTypes } = plansAndData(first);
  const found = new Map<string, Finding>();
  for (const plan of plans) {
    const report = checkChain({ root, files, customer: { plan, dataTypes } });
    for (const result of report.results) {
      if (result.verdict !== "broken" && result.verdict !== "not_stated") continue;
      const key = `${result.verdict} ${result.promise} ${result.supplier.site}`;
      const known = found.get(key);
      if (known) known.plans.push(plan);
      else found.set(key, { result, plans: [plan], fix: suggestRepair(report, result)!.askSupplier });
    }
  }
  return [...found.values()].sort((a, b) => Number(b.result.verdict === "broken") - Number(a.result.verdict === "broken"));
}

async function run(): Promise<number> {
  let options;
  try {
    options = parseArgs({
      allowPositionals: true,
      options: { file: { type: "string" }, strict: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean" }, at: { type: "string", multiple: true } },
    });
  } catch (error) {
    throw new CannotRun(`${(error as Error).message} See --help.`);
  }
  const { values, positionals } = options;
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  const book = new Map((values.at ?? []).map((pair) => {
    const cut = pair.indexOf("=");
    if (cut < 1) throw new CannotRun("--at needs two addresses, such as https://a.example=http://localhost:8080.");
    return [siteKey(pair.slice(0, cut)), pair.slice(cut + 1)] as const;
  }));
  if (positionals.length > 1) throw new CannotRun("Give one web address at a time.");

  const first = await firstFile(positionals[0], values.file, book);
  const root = siteKey(first.site);
  // Running the command is the go-ahead to read the public files.
  const { files, notRead } = await followChain([first], async () => true, (site) => readFile(site, book));
  const found = findings(root, files, first);
  const broken = found.filter(({ result }) => result.verdict === "broken");
  const failed = broken.length > 0 || (values.strict === true && (found.length > 0 || notRead.length > 0));

  if (values.json) {
    console.log(JSON.stringify({
      company: first.company, site: root, passed: !failed, filesRead: files.map((file) => file.site), notRead,
      findings: found.map(({ result, plans, fix }) => ({
        verdict: result.verdict, promise: result.promise, supplier: result.supplier.name, supplierSite: result.supplier.site, plans,
        reason: result.reason, path: result.path, fix, sources: [result.rootSource, result.supplierSource],
      })),
      canKeep: keepablePromises(root, files),
    }, null, 2));
    return failed ? 1 : 0;
  }

  console.log(`${first.company}: read ${files.length} ${files.length === 1 ? "file" : "files"}.`);
  for (const { site, reason } of notRead) console.log(`Not read: ${site} (${reason})`);
  for (const { result, plans, fix } of found) {
    console.log(`\n${VERDICT_LABELS[result.verdict]}: ${PROMISE_LABELS[result.promise]}, ${result.supplier.name} (${plans.join(", ")})`);
    console.log(`  ${result.reason}`);
    console.log(`  Path: ${result.path.join(" > ")}`);
    console.log(`  Fix: ${fix}`);
  }
  const keep = keepablePromises(root, files).filter((one) => one.brokenBy.length > 0);
  if (keep.length > 0) {
    console.log("\nThe closest promises that no supplier breaks:");
    for (const { promise, current, value } of keep) console.log(`  ${PROMISE_LABELS[promise]}: ${plainValue(value)} (now ${plainValue(current)})`);
  }
  const count = (number: number, word: string) => `${number} ${word}`;
  console.log(`\n${failed ? "FAIL" : "PASS"}: ${count(broken.length, "broken")}, ${count(found.length - broken.length, "not stated")}.`);
  return failed ? 1 : 0;
}

// Set the code instead of exiting, so a long report is printed in full.
process.exitCode = await run().catch((error) => {
  console.error(error instanceof CannotRun ? error.message : error);
  return 2;
});
