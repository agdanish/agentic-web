import { checkChain, type Customer, type Report } from "@flowdown/checker";
import { validatePromises } from "@flowdown/schema";
import { COMPANIES, ROOT } from "./companies.ts";

export interface LiveCheck {
  report: Report;
  received: string[];
  missing: string[];
  problems: string[];
}

/** Keeps the files the companies' agents sent since the page opened, and checks them. */
export class LiveChain {
  private readonly files = new Map<string, unknown>();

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
