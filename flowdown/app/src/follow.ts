import { siteKey } from "@flowdown/checker";
import { validatePromises, type PromisesFile } from "@flowdown/schema";

/** Limits for one chain, so a long or hostile one cannot keep the page busy. */
export const LIMITS = { companies: 25, depth: 5, bytes: 100_000, milliseconds: 8_000 };

/** Where a company's site really is, for the demo companies: they call themselves hr.example and so on. */
export type AddressBook = ReadonlyMap<string, string>;

/**
 * Turn what a visitor typed into the site's one spelling.
 *
 * @throws Error with a sentence for the visitor when the address cannot be used.
 */
export function readAddress(typed: string, book: AddressBook): string {
  const text = typed.trim().replace(/\/promises\.json$/, "");
  const full = /^[a-z]+:\/\//i.test(text) ? text : `https://${text}`;
  if (!text || !URL.canParse(full)) throw new Error("That is not a web address. Try one like https://your-company.com.");
  const site = siteKey(full);
  for (const [known, page] of book) if (site === known || site === siteKey(page)) return known;
  const problem = unsafe(site);
  if (problem) throw new Error(problem);
  return site;
}

/** Why the page should not read this address, or null. Files name their own suppliers, so this also guards against a file that points into the visitor's network. */
function unsafe(site: string): string | null {
  const url = new URL(site);
  if (url.protocol !== "https:") return "The address must start with https://.";
  const host = url.hostname;
  if (host.startsWith("[") || /^[\d.]+$/.test(host) || !host.includes(".") || /\.(localhost|local|internal|lan|home\.arpa)$/.test(host)) {
    return "The address must be a public website, not a computer on a private network.";
  }
  return null;
}

/** Read one company's promises.json from its own site. Sends no cookies, and no hint of which page asked. */
export async function readFile(site: string, book: AddressBook): Promise<PromisesFile> {
  const problem = book.has(site) ? null : unsafe(site);
  if (problem) throw new Error(problem);
  const page = book.get(site) ?? site;
  let response: Response;
  let text: string;
  try {
    response = await fetch(new URL("promises.json", page.endsWith("/") ? page : `${page}/`), {
      credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(LIMITS.milliseconds),
    });
    if (!response.ok) throw new Error(`its promises.json answered ${response.status}`);
    if (Number(response.headers.get("content-length")) > LIMITS.bytes) throw new Error("its promises.json is too large");
    text = await response.text();
  } catch (error) {
    // The browser does not say which of these it was.
    if (error instanceof TypeError) throw new Error("it has no promises.json that other sites may read (see how to publish one)");
    if (error instanceof DOMException) throw new Error("it did not answer in time");
    throw error;
  }
  if (text.length > LIMITS.bytes) throw new Error("its promises.json is too large");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("its promises.json is not JSON");
  }
  const checked = validatePromises(data);
  if (!checked.ok) throw new Error(`its promises.json does not match the format: ${checked.errors[0]}`);
  if (siteKey(checked.file.site) !== site) throw new Error(`its promises.json is for ${checked.file.site}`);
  return checked.file;
}

export interface Hop {
  site: string;
  /** Who named this company as a supplier, and what for. */
  usedBy: string;
  purpose: string;
}

export interface Followed {
  files: PromisesFile[];
  notRead: Array<{ site: string; reason: string }>;
}

/**
 * Follow a chain from its first companies, one step at a time. Nobody is contacted before
 * agree() says yes for exactly the companies in that step.
 */
export async function followChain(
  start: readonly PromisesFile[],
  agree: (hops: Hop[]) => Promise<boolean>,
  read: (site: string) => Promise<PromisesFile>,
): Promise<Followed> {
  const files = [...start];
  const notRead: Followed["notRead"] = [];
  const seen = new Set(start.map((file) => siteKey(file.site)));
  let latest: readonly PromisesFile[] = start;
  for (let depth = 1; latest.length > 0; depth += 1) {
    const hops = new Map<string, Hop>();
    for (const file of latest) {
      for (const supplier of file.suppliers) {
        const site = siteKey(supplier.site);
        if (!seen.has(site) && !hops.has(site)) hops.set(site, { site, usedBy: file.company, purpose: supplier.purpose });
      }
    }
    const next = [...hops.values()];
    if (next.length === 0) break;
    next.forEach((hop) => seen.add(hop.site));
    const skip = (reason: string) => notRead.push(...next.map(({ site }) => ({ site, reason })));
    if (depth > LIMITS.depth || files.length + next.length > LIMITS.companies) {
      skip("the chain is too long to follow");
      break;
    }
    if (!(await agree(next))) {
      skip("you chose not to read it");
      break;
    }
    const answers = await Promise.allSettled(next.map((hop) => read(hop.site)));
    latest = answers.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : []));
    files.push(...latest);
    answers.forEach((answer, index) => {
      if (answer.status === "rejected") notRead.push({ site: next[index]!.site, reason: (answer.reason as Error).message });
    });
  }
  return { files, notRead };
}
