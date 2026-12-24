import { PROMISE_NAMES, type PromiseName, type PromisesFile } from "@flowdown/schema";
import { indexFiles, siteKey, walkChain, type Path } from "./chain.ts";
import { checkAiTraining, checkBreachNotice, checkDataLocation, checkRetention, outcome, type Outcome } from "./rules.ts";
import type { CheckInput, Link, Report, Result, Source, Verdict, Warning } from "./types.ts";

export type * from "./types.ts";
export { formatValue, PROMISE_LABELS } from "./format.ts";
export { suggestRepair, type Repair } from "./repair.ts";
export { compareChains, type ChainChanges, type ValueChange } from "./compare.ts";
export { siteKey } from "./chain.ts";
export { keepablePromises, plansAndData, withChanges, type Change, type KeepablePromise } from "./change.ts";

/** When a supplier is reached in several ways, the first verdict in this list wins. */
const MOST_SERIOUS_FIRST: Verdict[] = ["broken", "not_stated", "kept", "out_of_scope"];

function moreSerious(a: Outcome, b: Outcome): boolean {
  const rank = MOST_SERIOUS_FIRST.indexOf(a.verdict) - MOST_SERIOUS_FIRST.indexOf(b.verdict);
  if (rank !== 0) return rank < 0;
  return (a.breachDelay?.supplierHours ?? 0) > (b.breachDelay?.supplierHours ?? 0);
}

/** Every last step of a path is one link. It is in scope when any path brings the customer's data over it. */
function linksOf(paths: Path[]): Link[] {
  const links = new Map<string, Link>();
  for (const { sites, outOfScope } of paths) {
    const [from, to] = sites.slice(-2) as [string, string];
    const key = `${from} ${to}`;
    links.set(key, { from, to, inScope: links.get(key)?.inScope || !outOfScope });
  }
  return [...links.values()];
}

function sourceOf(file: PromisesFile | undefined, promise: PromiseName): Source | null {
  const stated = file?.promises[promise];
  return stated?.sourceUrl !== undefined && stated.sourceQuote !== undefined
    ? { url: stated.sourceUrl, quote: stated.sourceQuote }
    : null;
}

/**
 * Compare a company's promises with those of every supplier in its chain.
 *
 * Pure code: no AI, no network and no clock, so the same input always gives the same report.
 *
 * @throws TypeError when the customer has no plan or no data types, since every supplier would then look out of scope.
 */
export function checkChain({ root, files, customer }: CheckInput): Report {
  if (!customer.plan.trim() || customer.dataTypes.length === 0) {
    throw new TypeError("The customer needs a plan and at least one data type.");
  }
  const warnings: Warning[] = [];
  const bySite = indexFiles(files, warnings);
  const rootSite = siteKey(root);
  const rootFile = bySite.get(rootSite);
  if (!rootFile) {
    warnings.push({ code: "root_missing", message: `No valid promises.json for ${rootSite}, so nothing was checked.` });
    return { root: rootSite, rootName: rootSite, links: [], results: [], warnings };
  }

  const nameOf = (site: string) => bySite.get(site)?.company ?? site;
  const { pathsBySupplier, complete } = walkChain(rootSite, bySite, nameOf, customer, warnings);

  const results: Result[] = [];
  for (const [site, paths] of pathsBySupplier) {
    const file = bySite.get(site);
    if (!file) warnings.push({ code: "file_missing", message: `No valid promises.json for ${site}. Its own suppliers are unknown.` });

    for (const promise of PROMISE_NAMES) {
      let worst: { path: Path; outcome: Outcome } | null = null;
      for (const path of paths) {
        const found = checkPath(promise, path);
        if (!worst || moreSerious(found, worst.outcome)) worst = { path, outcome: found };
      }
      let final = worst?.outcome ?? outcome("not_stated", "The chain is too large to check fully.");
      if (!complete && (final.verdict === "kept" || final.verdict === "out_of_scope")) {
        final = outcome("not_stated", `The chain is too large to check fully. On the paths checked: ${final.verdict}. ${final.reason}`);
      }
      const inScope = paths.filter((path) => !path.outOfScope).length;
      const notes = inScope > 1
        ? [...final.notes, `The customer's data reaches this supplier in ${inScope} ways. This is the most serious result.`]
        : final.notes;
      results.push({
        promise,
        supplier: { site, name: nameOf(site) },
        verdict: final.verdict,
        reason: final.reason,
        notes,
        rootValue: rootFile.promises[promise].value,
        supplierValue: file?.promises[promise].value ?? "not_stated",
        rootSource: sourceOf(rootFile, promise),
        supplierSource: sourceOf(file, promise),
        path: worst?.path.sites ?? [],
        breachDelay: final.breachDelay,
      });
    }
  }
  return { root: rootSite, rootName: rootFile.company, links: linksOf([...pathsBySupplier.values()].flat()), results, warnings };

  function checkPath(promise: PromiseName, path: Path): Outcome {
    if (path.outOfScope) return outcome("out_of_scope", path.outOfScope);
    if (path.unclear) return outcome("not_stated", path.unclear);
    const site = path.sites.at(-1)!;
    const names = { root: rootFile!.company, supplier: nameOf(site) };
    const ours = rootFile!.promises;
    const theirs = bySite.get(site)?.promises;
    if (!theirs) return outcome("not_stated", `${names.supplier} has no valid promises.json.`);

    const rootSilent = outcome("not_stated", `${names.root} does not state this promise.`);
    const supplierSilent = outcome("not_stated", `${names.supplier} does not state this.`);
    switch (promise) {
      case "dataLocation":
        if (ours.dataLocation.value === "not_stated") return rootSilent;
        if (theirs.dataLocation.value === "not_stated") return supplierSilent;
        return checkDataLocation(ours.dataLocation.value, theirs.dataLocation.value, names);
      case "retention":
        if (ours.retention.value === "not_stated") return rootSilent;
        if (theirs.retention.value === "not_stated") return supplierSilent;
        return checkRetention(ours.retention.value, theirs.retention.value, names);
      case "aiTraining":
        if (ours.aiTraining.value === "not_stated") return rootSilent;
        if (theirs.aiTraining.value === "not_stated") return supplierSilent;
        return checkAiTraining(ours.aiTraining.value, theirs.aiTraining.value, names);
      case "breachNotice":
        if (ours.breachNotice.value === "not_stated") return rootSilent;
        return checkBreachNotice(
          ours.breachNotice.value,
          path.sites.slice(1).map((stop) => ({ name: nameOf(stop), file: bySite.get(stop) ?? null })),
          names,
        );
    }
  }
}
