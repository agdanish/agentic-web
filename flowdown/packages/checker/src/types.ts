import type { NotStated, PromiseName, PromiseValues, PromisesFile } from "@flowdown/schema";

export type Verdict = "kept" | "broken" | "not_stated" | "out_of_scope";

export interface Customer {
  /** The plan the customer is on, as the root company names it. */
  plan: string;
  /** The types of data the customer gives the root company. */
  dataTypes: string[];
}

export interface CheckInput {
  /** The site of the company whose promises are checked. */
  root: string;
  /** The parsed promises.json files of the chain. Files that don't match the format are reported and skipped. */
  files: readonly unknown[];
  customer: Customer;
}

export interface Source {
  url: string;
  quote: string;
}

export interface BreachDelay {
  /** The notice hours of every supplier on the path, added up. */
  supplierHours: number;
  /** supplierHours plus the root company's own hours. Set only when the root's clock is own_awareness. */
  worstCaseTotalHours: number | null;
}

export interface Result {
  promise: PromiseName;
  supplier: { site: string; name: string };
  verdict: Verdict;
  reason: string;
  notes: string[];
  rootValue: PromiseValues[PromiseName] | NotStated;
  supplierValue: PromiseValues[PromiseName] | NotStated;
  rootSource: Source | null;
  supplierSource: Source | null;
  /** Sites from the root company to this supplier. */
  path: string[];
  /** Only for a breach notice that could be worked out. */
  breachDelay: BreachDelay | null;
}

export type WarningCode =
  | "root_missing"
  | "file_missing"
  | "file_invalid"
  | "file_duplicate"
  | "loop"
  | "too_many_paths";

export interface Warning {
  code: WarningCode;
  message: string;
}

/** One company using another, for drawing the chain. */
export interface Link {
  from: string;
  to: string;
  /** Whether the customer's data can go this way. */
  inScope: boolean;
}

export interface Report {
  root: string;
  rootName: string;
  links: Link[];
  /** One result per promise per supplier. Empty when the root company's file is missing. */
  results: Result[];
  warnings: Warning[];
}

export type { PromisesFile };
