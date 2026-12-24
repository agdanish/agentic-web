import { PROMISE_NAMES, validatePromises, type PromiseName, type PromisesFile } from "@flowdown/schema";
import { siteKey } from "./chain.ts";
import { plansAndData } from "./change.ts";
import { checkChain } from "./index.ts";
import type { Result } from "./types.ts";

export interface ValueChange {
  site: string;
  company: string;
  promise: PromiseName;
  before: Result["rootValue"];
  after: Result["rootValue"];
}

export interface BrokenPromise {
  promise: PromiseName;
  /** The supplier whose terms break it. */
  site: string;
  supplier: string;
}

export interface ChainChanges {
  /** Companies whose published values changed. */
  values: ValueChange[];
  /** Suppliers a company started or stopped using. */
  added: Array<{ site: string; usedBy: string }>;
  removed: Array<{ site: string; usedBy: string }>;
  /** Conflicts that are new, or gone, on any plan of the root company. */
  newlyBroken: BrokenPromise[];
  settled: BrokenPromise[];
}

const validFiles = (files: readonly unknown[]) =>
  new Map(files.map(validatePromises).flatMap((checked) => (checked.ok ? [[siteKey(checked.file.site), checked.file] as const] : [])));

/** Every conflict in the chain, on any plan and with every data type, by promise and supplier. */
function conflicts(root: string, files: Map<string, PromisesFile>): Map<string, BrokenPromise> {
  const found = new Map<string, BrokenPromise>();
  const rootFile = files.get(root);
  if (!rootFile) return found;
  const { plans, dataTypes } = plansAndData(rootFile);
  for (const plan of plans) {
    for (const { verdict, promise, supplier } of checkChain({ root, files: [...files.values()], customer: { plan, dataTypes } }).results) {
      if (verdict === "broken") found.set(`${promise} ${supplier.site}`, { promise, site: supplier.site, supplier: supplier.name });
    }
  }
  return found;
}

/** The same value, whatever the order of a list of regions. */
function same(a: Result["rootValue"], b: Result["rootValue"]): boolean {
  const plain = (value: Result["rootValue"]) =>
    JSON.stringify(Array.isArray(value) ? [...value].sort() : typeof value === "object" ? [value.hours, value.clockStart] : value);
  return plain(a) === plain(b);
}

/**
 * Compare a chain with an earlier copy of it: what the companies changed, and what that did
 * to the root company's promises. Returns null when nothing changed.
 *
 * Only companies whose files are in both copies are compared, since a file that could not
 * be read says nothing about a change. For the same reason a conflict counts as settled
 * only when the supplier's file was read again.
 */
export function compareChains(rootSite: string, before: readonly unknown[], after: readonly unknown[]): ChainChanges | null {
  const root = siteKey(rootSite);
  const [old, now] = [validFiles(before), validFiles(after)];
  const changes: ChainChanges = { values: [], added: [], removed: [], newlyBroken: [], settled: [] };
  if (!old.has(root) || !now.has(root)) return null;

  for (const [site, file] of now) {
    const earlier = old.get(site);
    if (!earlier) continue;
    for (const promise of PROMISE_NAMES) {
      const [was, is] = [earlier.promises[promise].value, file.promises[promise].value];
      if (!same(was, is)) changes.values.push({ site, company: file.company, promise, before: was, after: is });
    }
    const [had, has] = [earlier, file].map((one) => new Set(one.suppliers.map((supplier) => siteKey(supplier.site)))) as [Set<string>, Set<string>];
    for (const supplier of has) if (!had.has(supplier)) changes.added.push({ site: supplier, usedBy: file.company });
    for (const supplier of had) if (!has.has(supplier)) changes.removed.push({ site: supplier, usedBy: file.company });
  }

  const [oldConflicts, newConflicts] = [conflicts(root, old), conflicts(root, now)];
  const removed = new Set(changes.removed.map((one) => one.site));
  for (const [key, conflict] of newConflicts) if (!oldConflicts.has(key) && (old.has(conflict.site) || changes.added.some((one) => one.site === conflict.site))) changes.newlyBroken.push(conflict);
  for (const [key, conflict] of oldConflicts) if (!newConflicts.has(key) && (now.has(conflict.site) || removed.has(conflict.site))) changes.settled.push(conflict);

  return Object.values(changes).some((list) => list.length > 0) ? changes : null;
}
