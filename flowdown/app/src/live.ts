import { checkChain, type Customer, type Report } from "@flowdown/checker";
import { validatePromises, type PromisesFile } from "@flowdown/schema";
import { COMPANIES, ROOT } from "./companies.ts";

export interface LiveCheck {
  report: Report;
  received: string[];
  missing: string[];
  problems: string[];
}

/** Keeps the files the companies' agents sent since the page opened, and checks them. */
export class LiveChain {
  private readonly files = new Map<string, PromisesFile>();

  /** Take the private context of one agent turn. A file must be valid and name the company that sends in that field. */
  receive(context: Record<string, unknown>): string[] {
    const problems: string[] = [];
    for (const { field, site, name } of COMPANIES) {
      if (context[field] === undefined) continue;
      const checked = validatePromises(context[field]);
      if (!checked.ok) problems.push(`${name}'s agent sent a file that does not match the promises.json format.`);
      else if (checked.file.site !== site) problems.push(`${name}'s agent sent a file for ${checked.file.site}, so it was ignored.`);
      else this.files.set(field, checked.file);
    }
    return problems;
  }

  /**
   * Compare the files in this turn with the ones the companies publish on their own sites.
   *
   * Agents of several companies answer in one turn, and any of them could fill in another
   * one's field. The company's own site settles it: a file that differs is replaced by the
   * published one. When the site cannot be read, the agent's file stays, and is named.
   */
  async confirm(context: Record<string, unknown>, read: (site: string) => Promise<PromisesFile>): Promise<{ problems: string[]; unconfirmed: string[] }> {
    const problems: string[] = [];
    const unconfirmed: string[] = [];
    await Promise.all(COMPANIES.map(async ({ field, site, name }) => {
      const sent = this.files.get(field);
      if (context[field] === undefined || !sent) return;
      try {
        const published = await read(site);
        if (sameJson(sent, published)) return;
        this.files.set(field, published);
        problems.push(`The file sent for ${name} differs from the one on its own site, so the one on its site was used.`);
      } catch {
        unconfirmed.push(name);
      }
    }));
    return { problems, unconfirmed };
  }

  /** The files received so far, or null until the root company's file is here. */
  received(): unknown[] | null {
    return this.files.has(ROOT.field) ? [...this.files.values()] : null;
  }

  /** Check what has been received. Returns null until the root company's file is here. */
  check(customer: Customer, problems: string[] = []): LiveCheck | null {
    if (!this.files.has(ROOT.field)) return null;
    const has = (company: (typeof COMPANIES)[number]) => this.files.has(company.field);
    return {
      report: checkChain({ root: ROOT.site, files: [...this.files.values()], customer }),
      received: COMPANIES.filter(has).map((company) => company.name),
      missing: COMPANIES.filter((company) => !has(company)).map((company) => company.name),
      problems,
    };
  }
}

/** Whether two parsed JSON values are equal. The order of an object's keys does not matter. */
function sameJson(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [mine, theirs] = [Object.entries(a), Object.entries(b)];
  return mine.length === theirs.length && mine.every(([key, value]) => Object.hasOwn(b, key) && sameJson(value, (b as Record<string, unknown>)[key]));
}
