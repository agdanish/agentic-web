import { validatePromises, type PromisesFile, type Supplier } from "@flowdown/schema";
import type { Customer, Warning } from "./types.ts";

/** One way from the root company to a supplier. */
export interface Path {
  /** Sites from the root company to the supplier. */
  sites: string[];
  /** The customer's data types that can reach the supplier along this path. */
  dataTypes: string[];
  /** The plan in force at the supplier, as the supplier names it, or null when nobody states it. */
  plan: string | null;
  /** Why it cannot be told whether the customer's data reaches the supplier, or null when it can. */
  unclear: string | null;
  /** Why the customer's data does not reach the supplier, or null when it does. */
  outOfScope: string | null;
}

export interface Chain {
  /** Every way to reach each supplier, by site. A supplier has no paths only when the search was cut short. */
  pathsBySupplier: Map<string, Path[]>;
  /** False when the search stopped at MAX_PATHS. */
  complete: boolean;
}

/** The number of ways through a chain can double with each level, so the search needs a limit. */
export const MAX_PATHS = 10_000;

/** One spelling per company, so https://A.example/ and https://a.example are the same. */
export function siteKey(site: string): string {
  try {
    const url = new URL(site);
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  } catch {
    return site.trim();
  }
}

/** Index the valid files by site. For two files of one site, the later lastUpdated wins. */
export function indexFiles(files: readonly unknown[], warnings: Warning[]): Map<string, PromisesFile> {
  const bySite = new Map<string, PromisesFile>();
  files.forEach((data, index) => {
    const checked = validatePromises(data);
    if (!checked.ok) {
      warnings.push({
        code: "file_invalid",
        message: `File ${index + 1} does not match the promises.json format and was skipped: ${checked.errors.join("; ")}`,
      });
      return;
    }
    const key = siteKey(checked.file.site);
    const known = bySite.get(key);
    if (known) {
      warnings.push({ code: "file_duplicate", message: `More than one file for ${key}. The most recently updated one was used.` });
    }
    if (!known || checked.file.lastUpdated > known.lastUpdated) bySite.set(key, checked.file);
  });
  return bySite;
}

const normal = (text: string) => text.trim().toLowerCase();

function listed(list: string[], wanted: string): boolean {
  return list.some((item) => normal(item) === normal(wanted));
}

function step(from: Path, supplier: Supplier, nameOf: (site: string) => string, customer: Customer): Path {
  const site = siteKey(supplier.site);
  const parent = from.sites.at(-1)!;
  const next = (dataTypes: string[], outOfScope: string | null, unclear = from.unclear): Path => ({
    sites: [...from.sites, site],
    dataTypes,
    plan: supplier.supplierPlan ?? null,
    unclear,
    outOfScope,
  });

  if (from.outOfScope) {
    return next([], `This customer's data does not reach ${nameOf(parent)}, so it does not reach ${nameOf(site)} through it.`);
  }
  const plans = `${nameOf(parent)} uses ${nameOf(site)} for these plans: ${supplier.plans.join(", ")}.`;
  if (from.plan !== null && !listed(supplier.plans, from.plan)) {
    const whose = from.sites.length === 1 ? "The customer's plan" : `The plan ${nameOf(from.sites.at(-2)!)} buys`;
    return next([], `${plans} ${whose} is ${from.plan}.`);
  }
  // Only data that reached the previous company can be passed on.
  const dataTypes = from.dataTypes.filter((type) => listed(supplier.dataTypes, type));
  if (dataTypes.length === 0) {
    return next([], `${nameOf(site)} handles ${supplier.dataTypes.join(", ")} for ${nameOf(parent)}. The customer's data that reaches ${nameOf(parent)} is ${from.dataTypes.join(", ")}.`);
  }
  // With no stated plan, the customer's own plan name is only a hint: a match counts, but
  // a mismatch proves nothing, since each company names its own plans.
  if (from.plan === null && !listed(supplier.plans, customer.plan)) {
    return next(dataTypes, null, from.unclear ?? `${plans} ${nameOf(from.sites.at(-2)!)} does not state which plan it buys from ${nameOf(parent)}.`);
  }
  return next(dataTypes, null);
}

/** Find every supplier below the root company, and every way to reach each one without visiting a company twice. */
export function walkChain(
  root: string,
  files: Map<string, PromisesFile>,
  nameOf: (site: string) => string,
  customer: Customer,
  warnings: Warning[],
): Chain {
  const suppliersOf = (site: string) => files.get(site)?.suppliers ?? [];

  // List the suppliers first, so each one gets results even if the path search is cut short.
  const pathsBySupplier = new Map<string, Path[]>();
  const pending = [root];
  for (const site of pending) {
    for (const supplier of suppliersOf(site)) {
      const key = siteKey(supplier.site);
      if (key === root || pathsBySupplier.has(key)) continue;
      pathsBySupplier.set(key, []);
      pending.push(key);
    }
  }

  const loops = new Set<string>();
  const queue: Path[] = [{ sites: [root], dataTypes: customer.dataTypes, plan: customer.plan, unclear: null, outOfScope: null }];
  let complete = true;
  search: for (const path of queue) {
    for (const supplier of suppliersOf(path.sites.at(-1)!)) {
      const key = siteKey(supplier.site);
      const start = path.sites.indexOf(key);
      if (start >= 0) {
        // Start the loop at its first site by name, so each loop is reported once.
        const loop = path.sites.slice(start);
        const first = loop.indexOf([...loop].sort()[0]!);
        const ordered = [...loop.slice(first), ...loop.slice(0, first)];
        loops.add([...ordered, ordered[0]].join(" -> "));
        continue;
      }
      if (queue.length > MAX_PATHS) {
        complete = false;
        break search;
      }
      const next = step(path, supplier, nameOf, customer);
      queue.push(next);
      pathsBySupplier.get(key)!.push(next);
    }
  }

  for (const loop of loops) warnings.push({ code: "loop", message: `Supplier loop: ${loop}. Each company was visited once per path.` });
  if (!complete) {
    warnings.push({ code: "too_many_paths", message: `The chain has more than ${MAX_PATHS} paths, so not all were checked. Only broken verdicts are final.` });
  }
  return { pathsBySupplier, complete };
}
