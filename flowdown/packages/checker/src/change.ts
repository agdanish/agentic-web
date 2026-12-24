import { PROMISE_NAMES, validatePromises, type AiTraining, type BreachNotice, type PromiseName, type PromisesFile, type PromiseValues } from "@flowdown/schema";
import { siteKey } from "./chain.ts";
import { checkChain } from "./index.ts";
import { suggestRepair } from "./repair.ts";
import type { Result } from "./types.ts";

/** A value that differs from what a company published. */
export interface Change {
  site: string;
  promise: PromiseName;
  value: PromiseValues[PromiseName];
  /** Stands in for the source, since nobody published these words. */
  quote: string;
}

/** Copies of the files with the changes in them, to see what the chain would look like. The originals stay as they are. */
export function withChanges(files: readonly unknown[], changes: readonly Change[]): unknown[] {
  return files.map((data) => {
    const checked = validatePromises(data);
    if (!checked.ok) return data;
    const mine = changes.filter((change) => siteKey(change.site) === siteKey(checked.file.site));
    if (mine.length === 0) return data;
    const promises: Record<string, unknown> = { ...checked.file.promises };
    for (const { promise, value, quote } of mine) promises[promise] = { value, sourceUrl: checked.file.site, sourceQuote: quote };
    return { ...checked.file, promises };
  });
}

export interface KeepablePromise {
  promise: PromiseName;
  /** What the company promises today. */
  current: Result["rootValue"];
  /** The closest promise that no supplier's published terms break. Equal to current when nothing breaks it. */
  value: Result["rootValue"];
  /** Suppliers whose terms break today's promise. */
  brokenBy: string[];
  /** Suppliers whose part cannot be told, so even the new value is not confirmed. */
  unknown: string[];
}

const WEAKEST_LAST: AiTraining[] = ["never", "opt_in", "opt_out", "yes"];

function loosest(promise: PromiseName, values: Array<PromiseValues[PromiseName]>): PromiseValues[PromiseName] {
  switch (promise) {
    case "dataLocation": return [...new Set((values as string[][]).flat())];
    case "retention": return Math.max(...(values as number[]));
    case "aiTraining": return (values as AiTraining[]).reduce((a, b) => (WEAKEST_LAST.indexOf(b) > WEAKEST_LAST.indexOf(a) ? b : a));
    case "breachNotice": return (values as BreachNotice[]).reduce((a, b) => (b.hours > a.hours ? b : a));
  }
}

/** The root company's own plans and the data types it hands on. */
export function plansAndData(file: PromisesFile): { plans: string[]; dataTypes: string[] } {
  return {
    plans: [...new Set(file.suppliers.flatMap((supplier) => supplier.plans))],
    dataTypes: [...new Set(file.suppliers.flatMap((supplier) => supplier.dataTypes))],
  };
}

/**
 * Work out, for each promise, the closest one the company can make that its whole chain supports.
 *
 * A published promise covers every customer, so this looks at all plans and all data types, not
 * at one customer. Pure code, like the checker.
 */
export function keepablePromises(root: string, files: readonly unknown[]): KeepablePromise[] {
  const file = files.map(validatePromises).flatMap((checked) => (checked.ok && siteKey(checked.file.site) === siteKey(root) ? [checked.file] : []))
    .sort((a, b) => (a.lastUpdated < b.lastUpdated ? 1 : -1))[0];
  if (!file) return [];
  const { plans, dataTypes } = plansAndData(file);
  const reports = plans.map((plan) => checkChain({ root, files, customer: { plan, dataTypes } }));

  return PROMISE_NAMES.map((promise) => {
    const current = file.promises[promise].value;
    const names = { broken: new Set<string>(), unknown: new Set<string>() };
    const values = current === "not_stated" ? [] : [current];
    for (const report of reports) {
      for (const result of report.results.filter((other) => other.promise === promise)) {
        if (result.verdict === "not_stated") names.unknown.add(result.supplier.name);
        if (result.verdict !== "broken") continue;
        names.broken.add(result.supplier.name);
        values.push(suggestRepair(report, result)!.rootValue!);
      }
    }
    return {
      promise,
      current,
      value: values.length > 0 ? loosest(promise, values) : "not_stated",
      brokenBy: [...names.broken],
      unknown: current === "not_stated" ? [] : [...names.unknown],
    };
  });
}
