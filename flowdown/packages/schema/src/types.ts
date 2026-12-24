/** The TypeScript side of promises.schema.json. Change both together. */

export type NotStated = "not_stated";

export type AiTraining = "never" | "opt_in" | "opt_out" | "yes";
export type ClockStart = "own_awareness" | "supplier_awareness" | NotStated;

export interface BreachNotice {
  hours: number;
  clockStart: ClockStart;
}

/** What each promise's value looks like when it is stated. */
export interface PromiseValues {
  /** ISO 3166-1 alpha-2 country codes, or EU or EEA. */
  dataLocation: string[];
  /** Days until deletion after the contract ends. */
  retention: number;
  aiTraining: AiTraining;
  breachNotice: BreachNotice;
}

export type PromiseName = keyof PromiseValues;

export const PROMISE_NAMES = ["dataLocation", "retention", "aiTraining", "breachNotice"] as const satisfies readonly PromiseName[];

export interface StatedPromise<T> {
  value: T;
  sourceUrl: string;
  /** The exact words at sourceUrl. */
  sourceQuote: string;
}

export interface UnstatedPromise {
  value: NotStated;
  sourceUrl?: string;
  sourceQuote?: string;
}

export type CompanyPromise<T> = StatedPromise<T> | UnstatedPromise;

export interface Supplier {
  site: string;
  purpose: string;
  dataTypes: string[];
  /** This company's own plans that the supplier is used for. */
  plans: string[];
  /** The plan this company buys from the supplier, as the supplier names it. */
  supplierPlan?: string;
}

export interface PromisesFile {
  schemaVersion: "0.1";
  company: string;
  site: string;
  /** YYYY-MM-DD */
  lastUpdated: string;
  promises: { [K in PromiseName]: CompanyPromise<PromiseValues[K]> };
  suppliers: Supplier[];
}
